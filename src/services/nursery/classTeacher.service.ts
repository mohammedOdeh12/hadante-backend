import { AppDataSource } from "../../config/database";
import { ClassTeacher } from "../../entities/nursery/ClassTeacher";
import { User } from "../../entities/User";
import { Classroom } from "../../entities/nursery/Classroom";
import { Nursery } from "../../entities/Nursery";

export class ClassTeacherService {
    private classTeacherRepo = AppDataSource.getRepository(ClassTeacher);
    private userRepo = AppDataSource.getRepository(User);
    private classroomRepo = AppDataSource.getRepository(Classroom);
    private nurseryRepo = AppDataSource.getRepository(Nursery);

    // 1. إضافة (تعيين معلم لصف) - POST
    async assignTeacher(nurseryId: number, teacherId: number, classroomId: number) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        const teacher = await this.userRepo.findOneBy({ id: teacherId, nursery: { id: nurseryId } });
        if (!teacher) throw new Error("المعلم غير موجود أو لا يتبع لهذه الحضانة");

        const classroom = await this.classroomRepo.findOneBy({ id: classroomId, nursery: { id: nurseryId } });
        if (!classroom) throw new Error("الصف غير موجود أو لا يتبع لهذه الحضانة");

        const existingAssignment = await this.classTeacherRepo.findOne({
            where: { teacher: { id: teacherId }, classroom: { id: classroomId } }
        });
        if (existingAssignment) throw new Error("هذا المعلم معين في هذا الصف بالفعل");

        const classTeacher = this.classTeacherRepo.create({ teacher, classroom, nursery });
        return await this.classTeacherRepo.save(classTeacher);
    }

    // 2. جلب جميع التعيينات في الحضانة - GET
    async getAllAssignments(nurseryId: number) {
        return await this.classTeacherRepo.find({
            where: { nursery: { id: nurseryId } },
            relations: { teacher: true, classroom: true }
        });
    }

    // 3. جلب تعيين معين بالـ ID - GET By ID
    async getAssignmentById(assignmentId: number, nurseryId: number) {
        const assignment = await this.classTeacherRepo.findOne({
            where: { id: assignmentId, nursery: { id: nurseryId } },
            relations: { teacher: true, classroom: true }
        });
        if (!assignment) throw new Error("سجل التعيين غير موجود");
        return assignment;
    }

    // 4. جلب جميع المعلمين لصف معين - GET By Classroom
    async getTeachersByClassroom(nurseryId: number, classroomId: number) {
        return await this.classTeacherRepo.find({
            where: { classroom: { id: classroomId }, nursery: { id: nurseryId } },
            relations: { teacher: true }
        });
    }

    // 5. جلب جميع المعلمات/الموظفين النشطين التابعين للحضانة - GET /teachers
    async getNurseryTeachers(nurseryId: number) {
        return await this.userRepo.find({
            where: {
                nursery: { id: nurseryId },
                is_active: true,
            },
            relations: { role: true },
            order: { id: "ASC" },
        });
    }

    // 6. تعديل التعيين (تغيير المعلم أو الصف) - PUT
    async updateAssignment(assignmentId: number, nurseryId: number, data: { teacherId?: number; classroomId?: number }) {
        const assignment = await this.getAssignmentById(assignmentId, nurseryId);

        let newTeacherId = assignment.teacher.id;
        let newClassroomId = assignment.classroom.id;

        if (data.teacherId && data.teacherId !== assignment.teacher.id) {
            const teacher = await this.userRepo.findOneBy({ id: data.teacherId, nursery: { id: nurseryId } });
            if (!teacher) throw new Error("المعلم الجديد غير موجود");
            assignment.teacher = teacher;
            newTeacherId = teacher.id;
        }

        if (data.classroomId && data.classroomId !== assignment.classroom.id) {
            const classroom = await this.classroomRepo.findOneBy({ id: data.classroomId, nursery: { id: nurseryId } });
            if (!classroom) throw new Error("الصف الجديد غير موجود");
            assignment.classroom = classroom;
            newClassroomId = classroom.id;
        }

        if (data.teacherId || data.classroomId) {
            const duplicate = await this.classTeacherRepo.findOne({
                where: { teacher: { id: newTeacherId }, classroom: { id: newClassroomId } }
            });
            if (duplicate && duplicate.id !== assignmentId) {
                throw new Error("هذا التعيين (المعلم مع الصف) موجود بالفعل");
            }
        }

        return await this.classTeacherRepo.save(assignment);
    }

    // 7. حذف تعيين - DELETE
    async removeTeacher(assignmentId: number, nurseryId: number) {
        const assignment = await this.getAssignmentById(assignmentId, nurseryId);
        await this.classTeacherRepo.remove(assignment);
        return { message: "تم إلغاء تعيين المعلم من الصف بنجاح" };
    }
}
