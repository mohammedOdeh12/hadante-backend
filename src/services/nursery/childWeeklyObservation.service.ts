import { AppDataSource } from "../../config/database";
import {
    ChildWeeklyObservation,
    SocialSkillOption,
    CognitiveSkillOption,
    MotorSkillOption,
    LanguageSkillOption,
} from "../../entities/nursery/ChildWeeklyObservation";
import { Child } from "../../entities/nursery/Child";
import { Nursery } from "../../entities/Nursery";

function normalizeDateString(value: string, fieldLabel: string): string {
    const raw = String(value ?? "").trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        throw new Error(`صيغة ${fieldLabel} غير صالحة (المطلوب YYYY-MM-DD)`);
    }
    const parsed = new Date(`${raw}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
        throw new Error(`${fieldLabel} غير صحيح`);
    }
    return raw;
}

function formatDateOnly(value: string | Date): string {
    return typeof value === "string" ? value.slice(0, 10) : String(value).slice(0, 10);
}

function assertPositiveInt(value: number, label: string): number {
    if (!Number.isInteger(value) || value <= 0) {
        throw new Error(`${label} غير صالح`);
    }
    return value;
}

function normalizeSkillOption<T extends string>(
    value: unknown,
    enumObj: Record<string, T>,
    label: string
): T | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value !== "string") {
        throw new Error(`قيمة ${label} غير صالحة، يرجى الاختيار من القائمة المحددة`);
    }
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (!Object.values(enumObj).includes(trimmed as T)) {
        throw new Error(`قيمة ${label} غير صالحة، يرجى الاختيار من القائمة المحددة`);
    }
    return trimmed as T;
}

export class ChildWeeklyObservationService {
    private observationRepo = AppDataSource.getRepository(ChildWeeklyObservation);
    private childRepo = AppDataSource.getRepository(Child);
    private nurseryRepo = AppDataSource.getRepository(Nursery);

    private formatObservation(observation: ChildWeeklyObservation) {
        return {
            id: observation.id,
            weekStartDate: formatDateOnly(observation.weekStartDate),
            weekEndDate: formatDateOnly(observation.weekEndDate),
            socialSkills: observation.socialSkills ?? null,
            cognitiveSkills: observation.cognitiveSkills ?? null,
            motorSkills: observation.motorSkills ?? null,
            languageSkills: observation.languageSkills ?? null,
            generalNotes: observation.generalNotes ?? "",
            child: {
                id: observation.child.id,
                firstName: observation.child.firstName,
                lastName: observation.child.lastName,
                classroom: observation.child.classroom
                    ? {
                          id: observation.child.classroom.id,
                          name: observation.child.classroom.name,
                      }
                    : null,
            },
            classroom: observation.classroom
                ? {
                      id: observation.classroom.id,
                      name: observation.classroom.name,
                  }
                : null,
            createdAt: observation.createdAt,
            updatedAt: observation.updatedAt,
        };
    }

    private async findObservationEntity(observationId: number, nurseryId: number) {
        assertPositiveInt(observationId, "معرّف الملاحظة الأسبوعية");
        const observation = await this.observationRepo.findOne({
            where: { id: observationId, nursery: { id: nurseryId } },
            relations: { child: { classroom: true }, classroom: true },
        });
        if (!observation) {
            throw new Error("الملاحظة الأسبوعية غير موجودة أو لا تملك صلاحية الوصول إليها");
        }
        return observation;
    }

    // 0. جلب جميع الخيارات الثابتة للقوائم المنسدلة - GET /options
    getObservationOptions() {
        return {
            socialSkills: Object.values(SocialSkillOption),
            cognitiveSkills: Object.values(CognitiveSkillOption),
            motorSkills: Object.values(MotorSkillOption),
            languageSkills: Object.values(LanguageSkillOption),
        };
    }

    // 1. إنشاء ملاحظة أسبوعية جديدة لطفل - POST /
    async createObservation(
        nurseryId: number,
        data: {
            childId: number;
            weekStartDate: string;
            weekEndDate: string;
            socialSkills?: unknown;
            cognitiveSkills?: unknown;
            motorSkills?: unknown;
            languageSkills?: unknown;
            generalNotes?: string | null;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        if (!data.childId || !data.weekStartDate || !data.weekEndDate) {
            throw new Error(
                "رقم الطفل (childId)، تاريخ بداية الأسبوع (weekStartDate)، وتاريخ النهاية (weekEndDate) حقول مطلوبة"
            );
        }

        const childId = assertPositiveInt(Number(data.childId), "معرّف الطفل");
        const weekStartDate = normalizeDateString(data.weekStartDate, "تاريخ بداية الأسبوع");
        const weekEndDate = normalizeDateString(data.weekEndDate, "تاريخ نهاية الأسبوع");

        if (weekStartDate >= weekEndDate) {
            throw new Error("تاريخ بداية الأسبوع يجب أن يكون قبل تاريخ النهاية");
        }

        const socialSkills = normalizeSkillOption(
            data.socialSkills,
            SocialSkillOption,
            "المهارات الاجتماعية"
        );
        const cognitiveSkills = normalizeSkillOption(
            data.cognitiveSkills,
            CognitiveSkillOption,
            "المهارات الإدراكية"
        );
        const motorSkills = normalizeSkillOption(
            data.motorSkills,
            MotorSkillOption,
            "المهارات الحركية"
        );
        const languageSkills = normalizeSkillOption(
            data.languageSkills,
            LanguageSkillOption,
            "المهارات اللغوية"
        );

        const child = await this.childRepo.findOne({
            where: { id: childId, nursery: { id: nurseryId } },
            relations: { classroom: true },
        });
        if (!child) throw new Error("الطفل غير موجود أو لا يتبع لهذه الحضانة");

        const existingObservation = await this.observationRepo.findOne({
            where: {
                child: { id: childId },
                weekStartDate,
                nursery: { id: nurseryId },
            },
        });
        if (existingObservation) {
            throw new Error("يوجد تقييم أسبوعي مسجل لهذا الطفل في هذا الأسبوع مسبقاً");
        }

        const observation = this.observationRepo.create({
            weekStartDate,
            weekEndDate,
            socialSkills: socialSkills ?? null,
            cognitiveSkills: cognitiveSkills ?? null,
            motorSkills: motorSkills ?? null,
            languageSkills: languageSkills ?? null,
            generalNotes: data.generalNotes?.trim() || null,
            child,
            classroom: child.classroom ?? null,
            nursery,
        });

        const saved = await this.observationRepo.save(observation);
        return this.formatObservation(saved);
    }

    // 2. جلب جميع الملاحظات الأسبوعية - GET /
    async getAllObservations(
        nurseryId: number,
        filters?: { weekStartDate?: string; classroomId?: number; childId?: number }
    ) {
        const whereCondition: Record<string, unknown> = { nursery: { id: nurseryId } };

        if (filters?.weekStartDate) {
            whereCondition.weekStartDate = normalizeDateString(
                filters.weekStartDate,
                "تاريخ بداية الأسبوع"
            );
        }
        if (filters?.classroomId !== undefined) {
            whereCondition.classroom = {
                id: assertPositiveInt(filters.classroomId, "معرّف الصف"),
            };
        }
        if (filters?.childId !== undefined) {
            whereCondition.child = {
                id: assertPositiveInt(filters.childId, "معرّف الطفل"),
            };
        }

        const records = await this.observationRepo.find({
            where: whereCondition,
            relations: { child: { classroom: true }, classroom: true },
            order: { weekStartDate: "DESC", createdAt: "DESC", id: "DESC" },
        });
        return records.map((r) => this.formatObservation(r));
    }

    // 3. جلب جميع الملاحظات الأسبوعية لطفل معين - GET /child/:childId
    async getObservationsByChild(nurseryId: number, childId: number) {
        assertPositiveInt(childId, "معرّف الطفل");
        const records = await this.observationRepo.find({
            where: { child: { id: childId }, nursery: { id: nurseryId } },
            relations: { child: { classroom: true }, classroom: true },
            order: { weekStartDate: "DESC", createdAt: "DESC", id: "DESC" },
        });
        return records.map((r) => this.formatObservation(r));
    }

    // 4. جلب ملاحظة أسبوعية معينة بالـ ID - GET /:id
    async getObservationById(observationId: number, nurseryId: number) {
        const observation = await this.findObservationEntity(observationId, nurseryId);
        return this.formatObservation(observation);
    }

    // 5. تعديل ملاحظة أسبوعية - PUT /:id
    async updateObservation(
        observationId: number,
        nurseryId: number,
        data: {
            weekStartDate?: string;
            weekEndDate?: string;
            socialSkills?: unknown;
            cognitiveSkills?: unknown;
            motorSkills?: unknown;
            languageSkills?: unknown;
            generalNotes?: string | null;
        }
    ) {
        const observation = await this.findObservationEntity(observationId, nurseryId);

        const nextWeekStartDate =
            data.weekStartDate !== undefined
                ? normalizeDateString(data.weekStartDate, "تاريخ بداية الأسبوع")
                : formatDateOnly(observation.weekStartDate);
        const nextWeekEndDate =
            data.weekEndDate !== undefined
                ? normalizeDateString(data.weekEndDate, "تاريخ نهاية الأسبوع")
                : formatDateOnly(observation.weekEndDate);

        if (nextWeekStartDate >= nextWeekEndDate) {
            throw new Error("تاريخ بداية الأسبوع يجب أن يكون قبل تاريخ النهاية");
        }

        if (nextWeekStartDate !== formatDateOnly(observation.weekStartDate)) {
            const duplicate = await this.observationRepo.findOne({
                where: {
                    child: { id: observation.child.id },
                    weekStartDate: nextWeekStartDate,
                    nursery: { id: nurseryId },
                },
            });
            if (duplicate && duplicate.id !== observationId) {
                throw new Error(
                    "يوجد تقييم أسبوعي آخر لهذا الطفل في تاريخ البداية الجديد"
                );
            }
        }

        const socialSkills = normalizeSkillOption(
            data.socialSkills,
            SocialSkillOption,
            "المهارات الاجتماعية"
        );
        const cognitiveSkills = normalizeSkillOption(
            data.cognitiveSkills,
            CognitiveSkillOption,
            "المهارات الإدراكية"
        );
        const motorSkills = normalizeSkillOption(
            data.motorSkills,
            MotorSkillOption,
            "المهارات الحركية"
        );
        const languageSkills = normalizeSkillOption(
            data.languageSkills,
            LanguageSkillOption,
            "المهارات اللغوية"
        );

        observation.weekStartDate = nextWeekStartDate;
        observation.weekEndDate = nextWeekEndDate;

        if (socialSkills !== undefined) observation.socialSkills = socialSkills;
        if (cognitiveSkills !== undefined) observation.cognitiveSkills = cognitiveSkills;
        if (motorSkills !== undefined) observation.motorSkills = motorSkills;
        if (languageSkills !== undefined) observation.languageSkills = languageSkills;
        if (data.generalNotes !== undefined) {
            observation.generalNotes = data.generalNotes?.trim() || null;
        }

        const saved = await this.observationRepo.save(observation);
        return this.formatObservation(saved);
    }

    // 6. حذف ملاحظة أسبوعية - DELETE /:id
    async deleteObservation(observationId: number, nurseryId: number) {
        const observation = await this.findObservationEntity(observationId, nurseryId);
        await this.observationRepo.remove(observation);
        return { message: "تم حذف الملاحظة الأسبوعية بنجاح" };
    }
}
