import { AppDataSource } from "../../config/database";
import { ClassProgramActivity } from "../../entities/nursery/ClassProgramActivity";
import { ClassProgram } from "../../entities/nursery/ClassProgram";
import { Nursery } from "../../entities/Nursery";

function normalizeTime(value: string): string {
    const trimmed = String(value ?? "").trim();
    const match = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed);
    if (!match) {
        throw new Error("صيغة الوقت غير صالحة (المطلوب HH:MM)");
    }
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
        throw new Error("قيمة الوقت غير صالحة");
    }
    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export class ClassProgramActivityService {
    private activityRepo = AppDataSource.getRepository(ClassProgramActivity);
    private programRepo = AppDataSource.getRepository(ClassProgram);
    private nurseryRepo = AppDataSource.getRepository(Nursery);

    private formatActivity(activity: ClassProgramActivity) {
        return {
            id: activity.id,
            name: activity.name,
            description: activity.description ?? "",
            dayOfWeek: activity.dayOfWeek,
            startTime: String(activity.startTime).slice(0, 5),
            endTime: String(activity.endTime).slice(0, 5),
            classProgram: activity.classProgram
                ? {
                      id: activity.classProgram.id,
                      name: activity.classProgram.name,
                      classroom: activity.classProgram.classroom
                          ? {
                                id: activity.classProgram.classroom.id,
                                name: activity.classProgram.classroom.name,
                            }
                          : null,
                  }
                : null,
            createdAt: activity.createdAt,
            updatedAt: activity.updatedAt,
        };
    }

    private async findActivityEntity(activityId: number, nurseryId: number) {
        if (!Number.isInteger(activityId) || activityId <= 0) {
            throw new Error("معرّف النشاط غير صالح");
        }
        const activity = await this.activityRepo.findOne({
            where: { id: activityId, nursery: { id: nurseryId } },
            relations: { classProgram: { classroom: true } },
        });
        if (!activity) {
            throw new Error("النشاط غير موجود أو لا تملك صلاحية الوصول إليه");
        }
        return activity;
    }

    // 1. إضافة نشاط جديد لبرنامج - POST
    async createActivity(
        nurseryId: number,
        data: {
            name: string;
            description?: string;
            dayOfWeek: string;
            startTime: string;
            endTime: string;
            classProgramId: number;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        const name = data.name?.trim();
        const dayOfWeek = data.dayOfWeek?.trim();
        const classProgramId = Number(data.classProgramId);

        if (!name || !dayOfWeek || !data.startTime || !data.endTime || !Number.isInteger(classProgramId) || classProgramId <= 0) {
            throw new Error("جميع الحقول الأساسية مطلوبة (اسم النشاط، اليوم، وقت البداية والنهاية، ورقم البرنامج)");
        }

        const startTime = normalizeTime(data.startTime);
        const endTime = normalizeTime(data.endTime);

        if (startTime >= endTime) {
            throw new Error("وقت البداية يجب أن يكون قبل وقت النهاية");
        }

        const classProgram = await this.programRepo.findOne({
            where: { id: classProgramId, nursery: { id: nurseryId } },
            relations: { classroom: true },
        });
        if (!classProgram) throw new Error("البرنامج غير موجود أو لا يتبع لهذه الحضانة");

        const activity = this.activityRepo.create({
            name,
            description: data.description?.trim() || undefined,
            dayOfWeek,
            startTime,
            endTime,
            classProgram,
            nursery,
        });

        const saved = await this.activityRepo.save(activity);
        return this.formatActivity(saved);
    }

    // 2. جلب جميع الأنشطة في الحضانة - GET All
    async getAllActivities(nurseryId: number) {
        const activities = await this.activityRepo.find({
            where: { nursery: { id: nurseryId } },
            relations: { classProgram: { classroom: true } },
            order: { startTime: "ASC" },
        });
        return activities.map((a) => this.formatActivity(a));
    }

    // 3. جلب جميع الأنشطة التابعة لبرنامج معين - GET By Program
    async getActivitiesByProgram(nurseryId: number, programId: number) {
        if (!Number.isInteger(programId) || programId <= 0) {
            throw new Error("معرّف البرنامج غير صالح");
        }
        const activities = await this.activityRepo.find({
            where: { classProgram: { id: programId }, nursery: { id: nurseryId } },
            relations: { classProgram: { classroom: true } },
            order: { startTime: "ASC" },
        });
        return activities.map((a) => this.formatActivity(a));
    }

    // 4. جلب نشاط معين بالـ ID - GET By ID
    async getActivityById(activityId: number, nurseryId: number) {
        const activity = await this.findActivityEntity(activityId, nurseryId);
        return this.formatActivity(activity);
    }

    // 5. تعديل نشاط - PUT
    async updateActivity(
        activityId: number,
        nurseryId: number,
        data: {
            name?: string;
            description?: string;
            dayOfWeek?: string;
            startTime?: string;
            endTime?: string;
            classProgramId?: number;
        }
    ) {
        const activity = await this.findActivityEntity(activityId, nurseryId);

        if (data.classProgramId !== undefined) {
            const classProgramId = Number(data.classProgramId);
            if (!Number.isInteger(classProgramId) || classProgramId <= 0) {
                throw new Error("معرّف البرنامج غير صالح");
            }
            if (classProgramId !== activity.classProgram.id) {
                const classProgram = await this.programRepo.findOne({
                    where: { id: classProgramId, nursery: { id: nurseryId } },
                    relations: { classroom: true },
                });
                if (!classProgram) throw new Error("البرنامج الجديد غير موجود أو لا يتبع لهذه الحضانة");
                activity.classProgram = classProgram;
            }
        }

        if (data.name !== undefined) {
            const trimmedName = data.name.trim();
            if (!trimmedName) throw new Error("اسم النشاط لا يمكن أن يكون فارغاً");
            activity.name = trimmedName;
        }
        if (data.description !== undefined) {
            activity.description = data.description.trim();
        }
        if (data.dayOfWeek !== undefined) {
            const trimmedDay = data.dayOfWeek.trim();
            if (!trimmedDay) throw new Error("اليوم لا يمكن أن يكون فارغاً");
            activity.dayOfWeek = trimmedDay;
        }

        const startTime = normalizeTime(data.startTime ?? activity.startTime);
        const endTime = normalizeTime(data.endTime ?? activity.endTime);

        if (startTime >= endTime) {
            throw new Error("وقت البداية يجب أن يكون قبل وقت النهاية");
        }

        activity.startTime = startTime;
        activity.endTime = endTime;

        const saved = await this.activityRepo.save(activity);
        return this.formatActivity(saved);
    }

    // 6. حذف نشاط - DELETE
    async deleteActivity(activityId: number, nurseryId: number) {
        const activity = await this.findActivityEntity(activityId, nurseryId);
        await this.activityRepo.remove(activity);
        return { message: "تم حذف النشاط بنجاح" };
    }
}
