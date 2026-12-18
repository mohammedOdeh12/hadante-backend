import { LessThanOrEqual } from "typeorm";
import { AppDataSource } from "../../config/database";
import {
    ChildDailyReport,
    type AiFollowUpLevel,
    type AiLikelihood,
    type ReportAiInsights,
} from "../../entities/nursery/ChildDailyReport";

interface RawAiResponse {
    parentSummary?: string;
    followUpLevel?: string;
    confidenceNote?: string;
    highlights?: unknown;
    patternsAndPredictions?: unknown;
    homeRecommendations?: unknown;
}

function napMinutes(start?: string | null, end?: string | null): number | null {
    if (!start || !end) return null;
    const [sh, sm] = start.slice(0, 5).split(":").map(Number);
    const [eh, em] = end.slice(0, 5).split(":").map(Number);
    if (![sh, sm, eh, em].every(Number.isFinite)) return null;
    const diff = eh * 60 + em - (sh * 60 + sm);
    return diff > 0 ? diff : null;
}

function calcAgeMonths(dateOfBirth?: string | Date | null): number | null {
    if (!dateOfBirth) return null;
    const dob = new Date(dateOfBirth);
    if (Number.isNaN(dob.getTime())) return null;
    const now = new Date();
    const months =
        (now.getFullYear() - dob.getFullYear()) * 12 +
        (now.getMonth() - dob.getMonth());
    return months >= 0 ? months : null;
}

function cleanJsonText(raw: string): string {
    return raw
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();
}

function toStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) return [];
    return value
        .map((item) => String(item ?? "").trim())
        .filter(Boolean);
}

function normalizeFollowUpLevel(value?: string): AiFollowUpLevel {
    if (value === "watch" || value === "attention") return value;
    return "normal";
}

function normalizeLikelihood(value?: string): AiLikelihood {
    if (value === "high" || value === "medium") return value;
    return "low";
}

function normalizeMealTag(value: unknown): "all" | "half" | "none" | "other" {
    const normalized = String(value ?? "").trim().toLowerCase();
    if (normalized === "all" || normalized === "أكل الكل" || normalized === "الكل") return "all";
    if (normalized === "half" || normalized === "أكل النصف" || normalized === "النصف") return "half";
    if (normalized === "none" || normalized === "لم يأكل") return "none";
    return "other";
}

export class AiReportService {
    private reportRepo = AppDataSource.getRepository(ChildDailyReport);

    private buildHistoryMetrics(reports: ChildDailyReport[]) {
        const naps = reports
            .map((r) => napMinutes(r.napStartTime, r.napEndTime))
            .filter((n): n is number => n !== null);

        const moodCounts = reports.reduce<Record<string, number>>((acc, r) => {
            acc[r.mood] = (acc[r.mood] || 0) + 1;
            return acc;
        }, {});

        const mealStats = { all: 0, half: 0, none: 0 };
        for (const r of reports) {
            if (!r.meals || typeof r.meals !== "object") continue;
            for (const val of Object.values(r.meals)) {
                const tag = normalizeMealTag(val);
                if (tag !== "other") mealStats[tag] += 1;
            }
        }

        const avgNapMinutes = naps.length
            ? Math.round(naps.reduce((a, b) => a + b, 0) / naps.length)
            : null;

        const avgDiaperChanges = reports.length
            ? Number(
                  (
                      reports.reduce((sum, r) => sum + (r.diaperChanges || 0), 0) /
                      reports.length
                  ).toFixed(1)
              )
            : 0;

        return {
            totalReportsAnalyzed: reports.length,
            avgNapMinutes,
            avgDiaperChanges,
            moodCounts,
            mealStats,
            recentDays: reports.slice(0, 7).map((r) => ({
                date: r.date,
                mood: r.mood,
                meals: r.meals ?? {},
                napMinutes: napMinutes(r.napStartTime, r.napEndTime),
                diaperChanges: r.diaperChanges,
                notes: r.notes ?? "",
            })),
        };
    }

    async generateForReport(reportId: number, nurseryId: number) {
        const apiUrl = process.env.AI_API_URL?.trim();
        const apiKey = process.env.AI_API_KEY?.trim();
        const model = process.env.AI_MODEL?.trim();

        if (!apiUrl || !apiKey || !model) {
            throw new Error(
                "يرجى ضبط AI_API_URL و AI_API_KEY و AI_MODEL في ملف .env داخل الباك إند"
            );
        }

        const report = await this.reportRepo.findOne({
            where: { id: reportId, nursery: { id: nurseryId } },
            relations: { child: true, classroom: true },
        });
        if (!report) {
            throw new Error("التقرير اليومي غير موجود أو لا تملك صلاحية الوصول إليه");
        }

        // جلب آخر 14 تقريراً حتى تاريخ هذا التقرير فقط (بدون تواريخ مستقبلية)
        const history = await this.reportRepo.find({
            where: {
                child: { id: report.child.id },
                nursery: { id: nurseryId },
                date: LessThanOrEqual(report.date),
            },
            order: { date: "DESC" },
            take: 14,
        });

        const dob = (report.child as { dateOfBirth?: string | Date | null }).dateOfBirth;
        const anonymizedPayload = {
            childAgeMonths: calcAgeMonths(dob),
            today: {
                date: report.date,
                mood: report.mood,
                meals: report.meals ?? {},
                napMinutes: napMinutes(report.napStartTime, report.napEndTime),
                diaperChanges: report.diaperChanges,
                activities: report.activities ?? "",
                notes: report.notes ?? "",
                suppliesNeeded: report.suppliesNeeded ?? "",
            },
            historyMetrics: this.buildHistoryMetrics(history),
        };

        const systemPrompt = `
أنت مساعد تربوي متخصص في حضانات الأطفال. مهمتك تحليل التقرير اليومي للطفل مقارنة ببيانات الأيام السابقة لصياغة ملخص احترافي مناسب لتطبيق أولياء الأمور.

القواعد الصارمة:
1. اكتب بالعربية الفصحى السهلة والدافئة والمطمئنة، بدون ذكر اسم الطفل (استخدم صيغة مثل "طفلك" أو "الطفل").
2. يُمنع تقديم أي تشخيص طبي أو ذكر أمراض أو أدوية أو وصفات علاجية. اقتصر فقط على الملاحظات الروتينية (النوم، الأكل، المزاج، التفاعل).
3. إذا كان totalReportsAnalyzed أقل من 5، نبّه في confidenceNote إلى أن الأنماط والتوقعات مبدئية وستزداد دقتها مع تراكم التقارير.
4. أرجع كائن JSON فقط بدون أي نص إضافي أو علامات شرح، مطابقاً تماماً للشكل التالي:
{
  "parentSummary": "ملخص ودي ومرتب من 2 إلى 3 جمل جاهز للإرسال لولي الأمر",
  "followUpLevel": "normal | watch | attention",
  "confidenceNote": "ملاحظة قصيرة توضّح مدى كفاية البيانات المستخدمة في التحليل",
  "highlights": ["نقطة إيجابية أو إنجاز من يوم الطفل"],
  "patternsAndPredictions": [
    {
      "observation": "نمط روتيني مرصود أو توقع محتمل لليوم/الغد",
      "likelihood": "low | medium | high",
      "basis": "المستند الرقمي أو المقارنة من البيانات المرسلة"
    }
  ],
  "homeRecommendations": ["توصية عملية بسيطة للأهل في المنزل"]
}
`.trim();

        const response = await fetch(apiUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
                model,
                response_format: { type: "json_object" },
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: JSON.stringify(anonymizedPayload) },
                ],
            }),
        });

        if (!response.ok) {
            const errText = await response.text().catch(() => "");
            console.error("AI provider error:", response.status, errText);
            throw new Error("تعذر الاتصال بخدمة الذكاء الاصطناعي، تحقق من الإعدادات والمفتاح");
        }

        const result = (await response.json()) as {
            choices?: { message?: { content?: string } }[];
        };
        const rawContent = result.choices?.[0]?.message?.content;
        if (!rawContent) {
            throw new Error("لم يتم استلام محتوى صالح من خدمة الذكاء الاصطناعي");
        }

        let parsed: RawAiResponse;
        try {
            parsed = JSON.parse(cleanJsonText(rawContent)) as RawAiResponse;
        } catch {
            throw new Error("تنسيق الرد القادم من الذكاء الاصطناعي غير صالح، أعد المحاولة");
        }

        const rawPatterns = Array.isArray(parsed.patternsAndPredictions)
            ? parsed.patternsAndPredictions
            : [];

        const insights: ReportAiInsights = {
            followUpLevel: normalizeFollowUpLevel(parsed.followUpLevel),
            confidenceNote: String(parsed.confidenceNote ?? "").trim(),
            highlights: toStringArray(parsed.highlights),
            patternsAndPredictions: rawPatterns
                .map((item) => {
                    const obj = item as Record<string, unknown>;
                    return {
                        observation: String(obj.observation ?? "").trim(),
                        likelihood: normalizeLikelihood(String(obj.likelihood ?? "")),
                        basis: String(obj.basis ?? "").trim(),
                    };
                })
                .filter((p) => p.observation.length > 0),
            homeRecommendations: toStringArray(parsed.homeRecommendations),
        };

        report.aiSummary = String(parsed.parentSummary ?? "").trim() || null;
        report.aiInsights = insights;
        report.isAiApproved = false;
        report.aiGeneratedAt = new Date();

        return await this.reportRepo.save(report);
    }

    async approveForParents(
        reportId: number,
        nurseryId: number,
        editedSummary?: string
    ) {
        const report = await this.reportRepo.findOne({
            where: { id: reportId, nursery: { id: nurseryId } },
            relations: { child: true, classroom: true },
        });
        if (!report) {
            throw new Error("التقرير اليومي غير موجود أو لا تملك صلاحية الوصول إليه");
        }

        const nextSummary =
            editedSummary !== undefined ? editedSummary.trim() : report.aiSummary?.trim();

        if (!nextSummary) {
            throw new Error("يرجى توليد الملخص أو كتابته قبل اعتماده للأهل");
        }

        report.aiSummary = nextSummary;
        report.isAiApproved = true;

        return await this.reportRepo.save(report);
    }
}
