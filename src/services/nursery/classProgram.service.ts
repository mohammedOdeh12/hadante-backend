import { AppDataSource } from "../../config/database";
import { ClassProgram } from "../../entities/nursery/ClassProgram";
import { Classroom } from "../../entities/nursery/Classroom";
import { Nursery } from "../../entities/Nursery";

function normalizeDateString(value: Date | string): string {
    const raw =
        value instanceof Date
            ? value.toISOString().slice(0, 10)
            : String(value).trim().slice(0, 10);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(new Date(`${raw}T00:00:00Z`).getTime())) {
        throw new Error("صيغة التاريخ غير صالحة (المطلوب YYYY-MM-DD)");
    }
    return raw;
}

export class ClassProgramService {
    private programRepo = AppDataSource.getRepository(ClassProgram);
    private classroomRepo = AppDataSource.getRepository(Classroom);
    private nurseryRepo = AppDataSource.getRepository(Nursery);

    private formatProgram(program: ClassProgram) {
        return {
            id: program.id,
            name: program.name,
            description: program.description ?? "",
            startDate:
                program.startDate instanceof Date
                    ? program.startDate.toISOString().slice(0, 10)
                    : String(program.startDate).slice(0, 10),
            endDate:
                program.endDate instanceof Date
                    ? program.endDate.toISOString().slice(0, 10)
                    : String(program.endDate).slice(0, 10),
            isActive: Boolean(program.isActive),
            classroom: program.classroom
                ? {
                      id: program.classroom.id,
                      name: program.classroom.name,
                  }
                : null,
            createdAt: program.createdAt,
            updatedAt: program.updatedAt,
        };
    }

    private async findProgramEntity(programId: number, nurseryId: number) {
        if (!Number.isInteger(programId) || programId <= 0) {
            throw new Error("معرّف البرنامج غير صالح");
        }
        const program = await this.programRepo.findOne({
            where: { id: programId, nursery: { id: nurseryId } },
            relations: { classroom: true },
        });
        if (!program) {
            throw new Error("البرنامج غير موجود أو لا تملك صلاحية الوصول إليه");
        }
        return program;
    }

    // 1. إنشاء برنامج جديد لصف
    async createProgram(
        nurseryId: number,
        data: {
            name: string;
            description?: string;
            startDate: Date | string;
            endDate: Date | string;
            classroomId: number;
            isActive?: boolean;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        const name = data.name?.trim();
        const classroomId = Number(data.classroomId);
        if (!name || !data.startDate || !data.endDate || !Number.isInteger(classroomId) || classroomId <= 0) {
            throw new Error("اسم البرنامج، الصف، تاريخ البداية وتاريخ النهاية حقول مطلوبة");
        }

        const startDate = normalizeDateString(data.startDate);
        const endDate = normalizeDateString(data.endDate);
        if (startDate > endDate) {
            throw new Error("تاريخ البداية لا يمكن أن يكون بعد تاريخ النهاية");
        }

        const classroom = await this.classroomRepo.findOneBy({
            id: classroomId,
            nursery: { id: nurseryId },
        });
        if (!classroom) throw new Error("الصف غير موجود أو لا يتبع لهذه الحضانة");

        const program = this.programRepo.create({
            name,
            description: data.description?.trim() || undefined,
            startDate: startDate as unknown as Date,
            endDate: endDate as unknown as Date,
            isActive: data.isActive ?? true,
            classroom,
            nursery,
        });

        const saved = await this.programRepo.save(program);
        return this.formatProgram(saved);
    }

    // 2. جلب جميع البرامج في الحضانة
    async getAllPrograms(nurseryId: number) {
        const programs = await this.programRepo.find({
            where: { nursery: { id: nurseryId } },
            relations: { classroom: true },
            order: { startDate: "DESC", id: "DESC" },
        });
        return programs.map((p) => this.formatProgram(p));
    }

    // 3. جلب جميع البرامج التابعة لصف معين
    async getProgramsByClassroom(nurseryId: number, classroomId: number) {
        if (!Number.isInteger(classroomId) || classroomId <= 0) {
            throw new Error("معرّف الصف غير صالح");
        }
        const programs = await this.programRepo.find({
            where: { classroom: { id: classroomId }, nursery: { id: nurseryId } },
            relations: { classroom: true },
            order: { startDate: "DESC", id: "DESC" },
        });
        return programs.map((p) => this.formatProgram(p));
    }

    // 4. جلب برنامج معين بالـ ID
    async getProgramById(programId: number, nurseryId: number) {
        const program = await this.findProgramEntity(programId, nurseryId);
        return this.formatProgram(program);
    }

    // 5. تعديل برنامج
    async updateProgram(
        programId: number,
        nurseryId: number,
        data: {
            name?: string;
            description?: string;
            startDate?: Date | string;
            endDate?: Date | string;
            isActive?: boolean;
            classroomId?: number;
        }
    ) {
        const program = await this.findProgramEntity(programId, nurseryId);

        if (data.name !== undefined) {
            const trimmedName = data.name.trim();
            if (!trimmedName) throw new Error("اسم البرنامج لا يمكن أن يكون فارغاً");
            program.name = trimmedName;
        }
        if (data.description !== undefined) {
            program.description = data.description.trim();
        }
        if (data.isActive !== undefined) {
            program.isActive = Boolean(data.isActive);
        }

        if (data.classroomId !== undefined) {
            const classroomId = Number(data.classroomId);
            if (!Number.isInteger(classroomId) || classroomId <= 0) {
                throw new Error("معرّف الصف غير صالح");
            }
            if (!program.classroom || classroomId !== program.classroom.id) {
                const classroom = await this.classroomRepo.findOneBy({
                    id: classroomId,
                    nursery: { id: nurseryId },
                });
                if (!classroom) throw new Error("الصف الجديد غير موجود أو لا يتبع لهذه الحضانة");
                program.classroom = classroom;
            }
        }

        const currentStart = normalizeDateString(data.startDate ?? program.startDate);
        const currentEnd = normalizeDateString(data.endDate ?? program.endDate);

        if (currentStart > currentEnd) {
            throw new Error("تاريخ البداية لا يمكن أن يكون بعد تاريخ النهاية");
        }

        program.startDate = currentStart as unknown as Date;
        program.endDate = currentEnd as unknown as Date;

        const saved = await this.programRepo.save(program);
        return this.formatProgram(saved);
    }

    // 6. حذف برنامج
    async deleteProgram(programId: number, nurseryId: number) {
        const program = await this.findProgramEntity(programId, nurseryId);
        await this.programRepo.remove(program);
        return { message: "تم حذف البرنامج بنجاح" };
    }
}
