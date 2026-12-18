import { AppDataSource } from "../../config/database";
import { Classroom } from "../../entities/nursery/Classroom";
import { ClassTeacher } from "../../entities/nursery/ClassTeacher";
import { Nursery } from "../../entities/Nursery";
import { User } from "../../entities/User";

export class ClassroomService {
    private classroomRepo = AppDataSource.getRepository(Classroom);
    private classTeacherRepo = AppDataSource.getRepository(ClassTeacher);
    private nurseryRepo = AppDataSource.getRepository(Nursery);
    private userRepo = AppDataSource.getRepository(User);

    // 1. إضافة صف جديد مع إمكانية تعيين المعلمة المسؤولة
    async createClassroom(
        nurseryId: number,
        data: {
            name: string;
            capacity?: number;
            minAge?: number;
            maxAge?: number;
            teacherId?: number | null;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        const existingClassroom = await this.classroomRepo.findOneBy({
            name: data.name,
            nursery: { id: nurseryId },
        });
        if (existingClassroom) throw new Error("يوجد صف بهذا الاسم في هذه الحضانة");

        if (data.minAge && data.maxAge && data.minAge > data.maxAge) {
            throw new Error("الحد الأدنى للعمر لا يمكن أن يكون أكبر من الحد الأقصى");
        }

        const classroom = this.classroomRepo.create({
            name: data.name,
            capacity: data.capacity,
            minAge: data.minAge,
            maxAge: data.maxAge,
            nursery,
        });

        const savedClassroom = await this.classroomRepo.save(classroom);

        // ربط المعلمة بالصف إذا تم اختيارها
        if (data.teacherId) {
            const teacher = await this.userRepo.findOne({
                where: { id: Number(data.teacherId), nursery: { id: nurseryId } },
            });
            if (!teacher) throw new Error("المعلمة المختارة غير موجودة في هذه الحضانة");

            const assignment = this.classTeacherRepo.create({
                teacher,
                classroom: savedClassroom,
                nursery,
            });
            await this.classTeacherRepo.save(assignment);
        }

        return await this.getClassroomById(savedClassroom.id, nurseryId);
    }

    async getClassroomsByNursery(nurseryId: number) {
        return await this.classroomRepo.find({
            where: { nursery: { id: nurseryId } },
            relations: {
                children: true,
                classTeachers: {
                    teacher: true,
                },
            },
        });
    }

    async getClassroomById(classroomId: number, nurseryId: number) {
        const classroom = await this.classroomRepo.findOne({
            where: { id: classroomId, nursery: { id: nurseryId } },
            relations: {
                children: {
                    parent: true,
                },
                classTeachers: {
                    teacher: true,
                },
                nursery: true,
            },
        });
        if (!classroom) throw new Error("الصف غير موجود أو لا تملك صلاحية الوصول إليه");
        return classroom;
    }

    // 4. تعديل بيانات الصف وتحديث المعلمة المسؤولة
    async updateClassroom(
        classroomId: number,
        nurseryId: number,
        data: {
            name?: string;
            capacity?: number;
            minAge?: number;
            maxAge?: number;
            teacherId?: number | null;
        }
    ) {
        const classroom = await this.classroomRepo.findOne({
            where: { id: classroomId, nursery: { id: nurseryId } },
            relations: { nursery: true },
        });
        if (!classroom) throw new Error("الصف غير موجود أو لا تملك صلاحية الوصول إليه");

        if (data.name && data.name !== classroom.name) {
            const existingClassroom = await this.classroomRepo.findOneBy({
                name: data.name,
                nursery: { id: nurseryId },
            });
            if (existingClassroom) throw new Error("اسم الصف مستخدم مسبقاً");
            classroom.name = data.name;
        }

        if (data.capacity !== undefined) classroom.capacity = data.capacity;
        if (data.minAge !== undefined) classroom.minAge = data.minAge;
        if (data.maxAge !== undefined) classroom.maxAge = data.maxAge;

        if (classroom.minAge && classroom.maxAge && classroom.minAge > classroom.maxAge) {
            throw new Error("الحد الأدنى للعمر لا يمكن أن يكون أكبر من الحد الأقصى");
        }

        await this.classroomRepo.save(classroom);

        // تحديث المعلمة المسؤولة إذا تم تمرير teacherId
        if (data.teacherId !== undefined) {
            const existingAssignments = await this.classTeacherRepo.find({
                where: {
                    classroom: { id: classroomId },
                    nursery: { id: nurseryId },
                },
            });

            if (existingAssignments.length > 0) {
                await this.classTeacherRepo.remove(existingAssignments);
            }

            if (data.teacherId !== null) {
                const teacher = await this.userRepo.findOne({
                    where: { id: Number(data.teacherId), nursery: { id: nurseryId } },
                });
                if (!teacher) throw new Error("المعلمة المختارة غير موجودة في هذه الحضانة");

                const newAssignment = this.classTeacherRepo.create({
                    teacher,
                    classroom,
                    nursery: classroom.nursery,
                });
                await this.classTeacherRepo.save(newAssignment);
            }
        }

        return await this.getClassroomById(classroomId, nurseryId);
    }

    async deleteClassroom(classroomId: number, nurseryId: number) {
        const classroom = await this.getClassroomById(classroomId, nurseryId);
        await this.classroomRepo.remove(classroom);
        return { message: "تم حذف الصف بنجاح" };
    }
}