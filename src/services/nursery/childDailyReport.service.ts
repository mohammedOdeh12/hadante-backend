import { AppDataSource } from "../../config/database";
import { ChildDailyReport, ChildMood } from "../../entities/nursery/ChildDailyReport";
import { Child } from "../../entities/nursery/Child";
import { Nursery } from "../../entities/Nursery";

function normalizeTime(value?: string | null): string | null {
    if (value == null) return null;
    const trimmed = String(value).trim();
    return trimmed ? trimmed.slice(0, 5) : null;
}

export class ChildDailyReportService {
    private reportRepo = AppDataSource.getRepository(ChildDailyReport);
    private childRepo = AppDataSource.getRepository(Child);
    private nurseryRepo = AppDataSource.getRepository(Nursery);

    // 1. إنشاء تقرير يومي جديد لطفل - POST
    async createReport(
        nurseryId: number,
        data: {
            childId: number;
            date: string;
            mood?: ChildMood;
            meals?: Record<string, any>;
            napStartTime?: string | null;
            napEndTime?: string | null;
            diaperChanges?: number;
            activities?: string;
            notes?: string;
            suppliesNeeded?: string;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        if (!data.childId || !data.date) {
            throw new Error("رقم الطفل (childId) والتاريخ (date) مطلوبان");
        }

        const child = await this.childRepo.findOne({
            where: { id: data.childId, nursery: { id: nurseryId } },
            relations: { classroom: true }
        });
        if (!child) throw new Error("الطفل غير موجود أو لا يتبع لهذه الحضانة");

        // منع إنشاء أكثر من تقرير لنفس الطفل في نفس اليوم
        const existingReport = await this.reportRepo.findOne({
            where: {
                child: { id: data.childId },
                date: data.date,
                nursery: { id: nurseryId }
            }
        });
        if (existingReport) {
            throw new Error("يوجد تقرير يومي مسجل لهذا الطفل في هذا التاريخ مسبقاً");
        }

        const napStart = normalizeTime(data.napStartTime);
        const napEnd = normalizeTime(data.napEndTime);

        if (napStart && napEnd && napStart >= napEnd) {
            throw new Error("وقت بداية القيلولة يجب أن يكون قبل وقت النهاية");
        }

        const report = this.reportRepo.create({
            date: data.date,
            mood: data.mood || ChildMood.HAPPY,
            meals: data.meals,
            napStartTime: napStart,
            napEndTime: napEnd,
            diaperChanges: data.diaperChanges ?? 0,
            activities: data.activities,
            notes: data.notes,
            suppliesNeeded: data.suppliesNeeded,
            child,
            classroom: child.classroom || undefined,
            nursery
        });

        return await this.reportRepo.save(report);
    }

    // 2. جلب جميع التقارير اليومية (مع فلترة اختيارية بالتاريخ أو الصف) - GET All
    async getAllReports(nurseryId: number, filters?: { date?: string; classroomId?: number }) {
        const whereCondition: any = { nursery: { id: nurseryId } };

        if (filters?.date) {
            whereCondition.date = filters.date;
        }
        if (filters?.classroomId) {
            whereCondition.classroom = { id: filters.classroomId };
        }

        return await this.reportRepo.find({
            where: whereCondition,
            relations: { child: true, classroom: true },
            order: { date: "DESC", createdAt: "DESC" }
        });
    }

    // 3. جلب جميع تقارير طفل معين - GET By Child
    async getReportsByChild(nurseryId: number, childId: number) {
        return await this.reportRepo.find({
            where: { child: { id: childId }, nursery: { id: nurseryId } },
            relations: { classroom: true },
            order: { date: "DESC" }
        });
    }

    // 4. جلب تقرير معين بالـ ID - GET By ID
    async getReportById(reportId: number, nurseryId: number) {
        const report = await this.reportRepo.findOne({
            where: { id: reportId, nursery: { id: nurseryId } },
            relations: { child: true, classroom: true }
        });
        if (!report) throw new Error("التقرير اليومي غير موجود أو لا تملك صلاحية الوصول إليه");
        return report;
    }

    // 5. تعديل تقرير يومي - PUT
    async updateReport(
        reportId: number,
        nurseryId: number,
        data: {
            date?: string;
            mood?: ChildMood;
            meals?: Record<string, any>;
            napStartTime?: string | null;
            napEndTime?: string | null;
            diaperChanges?: number;
            activities?: string;
            notes?: string;
            suppliesNeeded?: string;
        }
    ) {
        const report = await this.getReportById(reportId, nurseryId);
        let contentChanged = false;

        if (data.date && data.date !== report.date) {
            const duplicate = await this.reportRepo.findOne({
                where: {
                    child: { id: report.child.id },
                    date: data.date,
                    nursery: { id: nurseryId }
                }
            });
            if (duplicate && duplicate.id !== reportId) {
                throw new Error("يوجد تقرير يومي آخر لهذا الطفل في التاريخ الجديد");
            }
            report.date = data.date;
            contentChanged = true;
        }

        if (data.mood && data.mood !== report.mood) {
            report.mood = data.mood;
            contentChanged = true;
        }

        if (
            data.meals !== undefined &&
            JSON.stringify(data.meals) !== JSON.stringify(report.meals ?? {})
        ) {
            report.meals = data.meals;
            contentChanged = true;
        }

        if (data.napStartTime !== undefined) {
            const nextStart = normalizeTime(data.napStartTime);
            if (nextStart !== normalizeTime(report.napStartTime)) {
                report.napStartTime = nextStart;
                contentChanged = true;
            }
        }

        if (data.napEndTime !== undefined) {
            const nextEnd = normalizeTime(data.napEndTime);
            if (nextEnd !== normalizeTime(report.napEndTime)) {
                report.napEndTime = nextEnd;
                contentChanged = true;
            }
        }

        if (data.diaperChanges !== undefined && data.diaperChanges !== report.diaperChanges) {
            report.diaperChanges = data.diaperChanges;
            contentChanged = true;
        }

        if (data.activities !== undefined && data.activities !== (report.activities ?? "")) {
            report.activities = data.activities;
            contentChanged = true;
        }

        if (data.notes !== undefined && data.notes !== (report.notes ?? "")) {
            report.notes = data.notes;
            contentChanged = true;
        }

        if (
            data.suppliesNeeded !== undefined &&
            data.suppliesNeeded !== (report.suppliesNeeded ?? "")
        ) {
            report.suppliesNeeded = data.suppliesNeeded;
            contentChanged = true;
        }

        const currentNapStart = normalizeTime(report.napStartTime);
        const currentNapEnd = normalizeTime(report.napEndTime);
        if (currentNapStart && currentNapEnd && currentNapStart >= currentNapEnd) {
            throw new Error("وقت بداية القيلولة يجب أن يكون قبل وقت النهاية");
        }

        if (contentChanged && report.isAiApproved) {
            report.isAiApproved = false;
        }

        return await this.reportRepo.save(report);
    }

    // 6. حذف تقرير يومي - DELETE
    async deleteReport(reportId: number, nurseryId: number) {
        const report = await this.getReportById(reportId, nurseryId);
        await this.reportRepo.remove(report);
        return { message: "تم حذف التقرير اليومي بنجاح" };
    }
}
