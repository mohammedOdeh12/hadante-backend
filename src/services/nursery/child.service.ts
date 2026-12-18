import { AppDataSource } from "../../config/database";
import { Child, ChildStatus } from "../../entities/nursery/Child";
import { Nursery } from "../../entities/Nursery";
import { Parent } from "../../entities/nursery/Parent";
import { Classroom } from "../../entities/nursery/Classroom";

export class ChildService {
    private childRepo = AppDataSource.getRepository(Child);
    private nurseryRepo = AppDataSource.getRepository(Nursery);
    private parentRepo = AppDataSource.getRepository(Parent);
    private classroomRepo = AppDataSource.getRepository(Classroom);

    // التحقق من صحة حالة الطفل
    private normalizeStatus(status?: string): ChildStatus {
        if (!status) return ChildStatus.ACTIVE;
        const validStatuses = Object.values(ChildStatus);
        if (!validStatuses.includes(status as ChildStatus)) {
            throw new Error("حالة الطفل غير صالحة");
        }
        return status as ChildStatus;
    }

    // حساب عمر الطفل الدقيق بالسنوات (يدعم الكسور مثل 1.5 و 2.5)
    private calculateExactAgeInYears(dateOfBirth: Date | string): number {
        const birth = new Date(dateOfBirth);
        if (Number.isNaN(birth.getTime())) {
            throw new Error("تاريخ الميلاد غير صالح");
        }

        const now = new Date();
        let years = now.getFullYear() - birth.getFullYear();
        const monthDiff = now.getMonth() - birth.getMonth();
        const dayDiff = now.getDate() - birth.getDate();

        if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
            years--;
        }

        let months = now.getMonth() - birth.getMonth();
        if (dayDiff < 0) months--;
        if (months < 0) months += 12;

        return Number((years + months / 12).toFixed(2));
    }

    // التحقق من توافق عمر الطفل مع الفئة العمرية للصف
    private validateClassroomAgeCompatibility(
        dateOfBirth: Date | string | null | undefined,
        classroom: Classroom | null | undefined
    ): void {
        if (!classroom) return;

        const hasMinAge =
            classroom.minAge !== null && classroom.minAge !== undefined;
        const hasMaxAge =
            classroom.maxAge !== null && classroom.maxAge !== undefined;

        if (!hasMinAge && !hasMaxAge) return;

        if (!dateOfBirth) {
            throw new Error(
                `يرجى إدخال تاريخ ميلاد الطفل للتحقق من توافقه مع الفئة العمرية لصف "${classroom.name}"`
            );
        }

        const childAge = this.calculateExactAgeInYears(dateOfBirth);

        if (hasMinAge && childAge < classroom.minAge) {
            throw new Error(
                `عمر الطفل (${childAge} سنة) أقل من الحد الأدنى المسموح في صف "${classroom.name}" (${classroom.minAge} سنة)`
            );
        }

        if (hasMaxAge && childAge > classroom.maxAge) {
            throw new Error(
                `عمر الطفل (${childAge} سنة) أكبر من الحد الأقصى المسموح في صف "${classroom.name}" (${classroom.maxAge} سنة)`
            );
        }
    }

    // 1. إضافة طفل جديد
    async createChild(
        nurseryId: number,
        data: {
            firstName: string;
            lastName: string;
            dateOfBirth?: Date | string;
            gender?: string;
            status?: string;
            parentId: number;
            classroomId?: number;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        const parent = await this.parentRepo.findOneBy({
            id: Number(data.parentId),
            nursery: { id: nurseryId },
        });
        if (!parent) {
            throw new Error("ولي الأمر غير موجود أو لا يتبع لهذه الحضانة");
        }

        let classroom: Classroom | undefined = undefined;
        if (data.classroomId) {
            const foundClassroom = await this.classroomRepo.findOne({
                where: { id: Number(data.classroomId), nursery: { id: nurseryId } },
                relations: { children: true },
            });
            if (!foundClassroom) {
                throw new Error("الصف غير موجود أو لا يتبع لهذه الحضانة");
            }

            // فحص السعة القصوى للصف
            if (
                foundClassroom.capacity &&
                Array.isArray(foundClassroom.children) &&
                foundClassroom.children.length >= foundClassroom.capacity
            ) {
                throw new Error(
                    `صف "${foundClassroom.name}" ممتلئ بالكامل (السعة القصوى: ${foundClassroom.capacity})`
                );
            }

            // فحص الفئة العمرية للصف
            this.validateClassroomAgeCompatibility(
                data.dateOfBirth,
                foundClassroom
            );

            classroom = foundClassroom;
        }

        const child = this.childRepo.create({
            firstName: data.firstName,
            lastName: data.lastName,
            dateOfBirth: data.dateOfBirth as any,
            gender: data.gender,
            status: this.normalizeStatus(data.status),
            parent,
            classroom,
            nursery,
        });

        return await this.childRepo.save(child);
    }

    // 2. جلب جميع الأطفال التابعين للحضانة
    async getChildrenByNursery(nurseryId: number) {
        return await this.childRepo.find({
            where: { nursery: { id: nurseryId } },
            relations: { parent: true, classroom: true },
            order: { id: "DESC" },
        });
    }

    // 3. جلب طفل معين بالـ ID
    async getChildById(childId: number, nurseryId: number) {
        const child = await this.childRepo.findOne({
            where: { id: childId, nursery: { id: nurseryId } },
            relations: { parent: true, classroom: true },
        });
        if (!child) {
            throw new Error("الطفل غير موجود أو لا تملك صلاحية الوصول إليه");
        }
        return child;
    }

    // 4. تعديل بيانات طفل
    async updateChild(
        childId: number,
        nurseryId: number,
        data: {
            firstName?: string;
            lastName?: string;
            dateOfBirth?: Date | string | null;
            gender?: string | null;
            status?: string;
            parentId?: number;
            classroomId?: number | null;
        }
    ) {
        const child = await this.getChildById(childId, nurseryId);
        const previousClassroomId = child.classroom?.id ?? null;

        if (data.firstName !== undefined) child.firstName = data.firstName;
        if (data.lastName !== undefined) child.lastName = data.lastName;
        if (data.dateOfBirth !== undefined) {
            child.dateOfBirth = data.dateOfBirth as any;
        }
        if (data.gender !== undefined) child.gender = data.gender as any;
        if (data.status !== undefined) {
            child.status = this.normalizeStatus(data.status);
        }

        if (data.parentId !== undefined) {
            const parent = await this.parentRepo.findOneBy({
                id: Number(data.parentId),
                nursery: { id: nurseryId },
            });
            if (!parent) {
                throw new Error("ولي الأمر غير موجود أو لا يتبع لهذه الحضانة");
            }
            child.parent = parent;
        }

        if (data.classroomId !== undefined) {
            if (data.classroomId === null) {
                child.classroom = null as any;
            } else {
                const classroom = await this.classroomRepo.findOne({
                    where: {
                        id: Number(data.classroomId),
                        nursery: { id: nurseryId },
                    },
                    relations: { children: true },
                });
                if (!classroom) {
                    throw new Error("الصف غير موجود أو لا يتبع لهذه الحضانة");
                }

                // فحص السعة إذا تم نقل الطفل لصف جديد
                if (
                    classroom.id !== previousClassroomId &&
                    classroom.capacity &&
                    Array.isArray(classroom.children) &&
                    classroom.children.length >= classroom.capacity
                ) {
                    throw new Error(
                        `صف "${classroom.name}" ممتلئ بالكامل (السعة القصوى: ${classroom.capacity})`
                    );
                }

                child.classroom = classroom;
            }
        }

        // التحقق من توافق العمر مع الصف سواء تغير الصف أو تغير تاريخ الميلاد
        this.validateClassroomAgeCompatibility(
            child.dateOfBirth,
            child.classroom
        );

        return await this.childRepo.save(child);
    }

    // 5. حذف طفل
    async deleteChild(childId: number, nurseryId: number) {
        const child = await this.getChildById(childId, nurseryId);
        await this.childRepo.remove(child);
        return { message: "تم حذف الطفل بنجاح" };
    }
}