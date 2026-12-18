import { AppDataSource } from "../../config/database";
import { ChildAttendance, AttendanceStatus } from "../../entities/nursery/ChildAttendance";
import { Child } from "../../entities/nursery/Child";
import { Nursery } from "../../entities/Nursery";

function normalizeDateString(value: string): string {
    const raw = String(value ?? "").trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        throw new Error("صيغة التاريخ غير صالحة (المطلوب YYYY-MM-DD)");
    }
    const parsed = new Date(`${raw}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
        throw new Error("التاريخ المدخل غير صحيح");
    }
    return raw;
}

function normalizeTime(value: string | null | undefined): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    const trimmed = String(value).trim();
    if (!trimmed) return null;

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

export class ChildAttendanceService {
    private attendanceRepo = AppDataSource.getRepository(ChildAttendance);
    private childRepo = AppDataSource.getRepository(Child);
    private nurseryRepo = AppDataSource.getRepository(Nursery);

    private formatAttendance(record: ChildAttendance) {
        const resolvedClassroom = record.classroom ?? record.child?.classroom ?? null;
        return {
            id: record.id,
            date:
                typeof record.date === "string"
                    ? record.date.slice(0, 10)
                    : String(record.date).slice(0, 10),
            status: record.status,
            checkInTime: record.checkInTime ? String(record.checkInTime).slice(0, 5) : null,
            checkOutTime: record.checkOutTime ? String(record.checkOutTime).slice(0, 5) : null,
            notes: record.notes ?? "",
            child: record.child
                ? {
                      id: record.child.id,
                      firstName: record.child.firstName,
                      lastName: record.child.lastName,
                      classroom: record.child.classroom
                          ? {
                                id: record.child.classroom.id,
                                name: record.child.classroom.name,
                            }
                          : null,
                  }
                : null,
            classroom: resolvedClassroom
                ? {
                      id: resolvedClassroom.id,
                      name: resolvedClassroom.name,
                  }
                : null,
            createdAt: record.createdAt,
            updatedAt: record.updatedAt,
        };
    }

    private async findAttendanceEntity(attendanceId: number, nurseryId: number) {
        if (!Number.isInteger(attendanceId) || attendanceId <= 0) {
            throw new Error("معرّف سجل الحضور غير صالح");
        }
        const record = await this.attendanceRepo.findOne({
            where: { id: attendanceId, nursery: { id: nurseryId } },
            relations: { child: { classroom: true }, classroom: true },
        });
        if (!record) {
            throw new Error("سجل الحضور غير موجود أو لا تملك صلاحية الوصول إليه");
        }
        return record;
    }

    // 1. تسجيل حضور/غياب طفل - POST
    async recordAttendance(
        nurseryId: number,
        data: {
            childId: number;
            date: string;
            status?: AttendanceStatus;
            checkInTime?: string | null;
            checkOutTime?: string | null;
            notes?: string | null;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        const childId = Number(data.childId);
        if (!Number.isInteger(childId) || childId <= 0 || !data.date) {
            throw new Error("رقم الطفل (childId) والتاريخ (date) مطلوبان");
        }

        const date = normalizeDateString(data.date);
        const status = data.status ?? AttendanceStatus.PRESENT;
        if (!Object.values(AttendanceStatus).includes(status)) {
            throw new Error("حالة الحضور غير صالحة. القيم المسموحة: present, absent, late, excused");
        }

        const child = await this.childRepo.findOne({
            where: { id: childId, nursery: { id: nurseryId } },
            relations: { classroom: true },
        });
        if (!child) throw new Error("الطفل غير موجود أو لا يتبع لهذه الحضانة");

        // منع تكرار تسجيل الحضور لنفس الطفل في نفس اليوم
        const existingRecord = await this.attendanceRepo.findOne({
            where: {
                child: { id: childId },
                date,
                nursery: { id: nurseryId },
            },
        });
        if (existingRecord) {
            throw new Error("تم تسجيل حضور أو غياب هذا الطفل في هذا التاريخ مسبقاً");
        }

        const isAbsentLike =
            status === AttendanceStatus.ABSENT || status === AttendanceStatus.EXCUSED;

        const checkInTime = isAbsentLike ? null : (normalizeTime(data.checkInTime) ?? null);
        const checkOutTime = isAbsentLike ? null : (normalizeTime(data.checkOutTime) ?? null);

        if (checkInTime && checkOutTime && checkInTime >= checkOutTime) {
            throw new Error("وقت الحضور يجب أن يكون قبل وقت الانصراف");
        }

        const attendance = this.attendanceRepo.create({
            date,
            status,
            checkInTime,
            checkOutTime,
            notes: data.notes?.trim() || null,
            child,
            classroom: child.classroom ?? null,
            nursery,
        });

        const saved = await this.attendanceRepo.save(attendance);
        return this.formatAttendance(saved);
    }

    // 2. جلب جميع سجلات الحضور في الحضانة (مع فلترة اختيارية بالتاريخ أو الصف) - GET All
    async getAllAttendances(
        nurseryId: number,
        filters?: { date?: string; classroomId?: number }
    ) {
        const whereCondition: Record<string, unknown> = { nursery: { id: nurseryId } };

        if (filters?.date) {
            whereCondition.date = normalizeDateString(filters.date);
        }
        if (filters?.classroomId !== undefined) {
            if (!Number.isInteger(filters.classroomId) || filters.classroomId <= 0) {
                throw new Error("معرّف الصف غير صالح");
            }
            whereCondition.classroom = { id: filters.classroomId };
        }

        const records = await this.attendanceRepo.find({
            where: whereCondition,
            relations: { child: { classroom: true }, classroom: true },
            order: { date: "DESC", createdAt: "DESC", id: "DESC" },
        });

        return records.map((r) => this.formatAttendance(r));
    }

    // 3. جلب سجل حضور طفل معين - GET By Child
    async getAttendanceByChild(nurseryId: number, childId: number) {
        if (!Number.isInteger(childId) || childId <= 0) {
            throw new Error("معرّف الطفل غير صالح");
        }
        const records = await this.attendanceRepo.find({
            where: { child: { id: childId }, nursery: { id: nurseryId } },
            relations: { child: { classroom: true }, classroom: true },
            order: { date: "DESC", id: "DESC" },
        });
        return records.map((r) => this.formatAttendance(r));
    }

    // 4. جلب سجل حضور معين بالـ ID - GET By ID
    async getAttendanceById(attendanceId: number, nurseryId: number) {
        const record = await this.findAttendanceEntity(attendanceId, nurseryId);
        return this.formatAttendance(record);
    }

    // 5. تعديل سجل حضور - PUT
    async updateAttendance(
        attendanceId: number,
        nurseryId: number,
        data: {
            date?: string;
            status?: AttendanceStatus;
            checkInTime?: string | null;
            checkOutTime?: string | null;
            notes?: string | null;
        }
    ) {
        const record = await this.findAttendanceEntity(attendanceId, nurseryId);

        if (data.date !== undefined) {
            const nextDate = normalizeDateString(data.date);
            if (nextDate !== String(record.date).slice(0, 10)) {
                const duplicate = await this.attendanceRepo.findOne({
                    where: {
                        child: { id: record.child.id },
                        date: nextDate,
                        nursery: { id: nurseryId },
                    },
                });
                if (duplicate && duplicate.id !== attendanceId) {
                    throw new Error("يوجد سجل حضور آخر لهذا الطفل في التاريخ الجديد");
                }
                record.date = nextDate;
            }
        }

        if (data.status !== undefined) {
            if (!Object.values(AttendanceStatus).includes(data.status)) {
                throw new Error("حالة الحضور غير صالحة");
            }
            record.status = data.status;
        }

        if (data.notes !== undefined) {
            record.notes = data.notes?.trim() || null;
        }

        if (!record.classroom && record.child?.classroom) {
            record.classroom = record.child.classroom;
        }

        const isAbsentLike =
            record.status === AttendanceStatus.ABSENT ||
            record.status === AttendanceStatus.EXCUSED;

        if (isAbsentLike) {
            record.checkInTime = null;
            record.checkOutTime = null;
        } else {
            if (data.checkInTime !== undefined) {
                record.checkInTime = normalizeTime(data.checkInTime) ?? null;
            } else if (record.checkInTime) {
                record.checkInTime = normalizeTime(record.checkInTime) ?? null;
            }

            if (data.checkOutTime !== undefined) {
                record.checkOutTime = normalizeTime(data.checkOutTime) ?? null;
            } else if (record.checkOutTime) {
                record.checkOutTime = normalizeTime(record.checkOutTime) ?? null;
            }

            if (
                record.checkInTime &&
                record.checkOutTime &&
                record.checkInTime >= record.checkOutTime
            ) {
                throw new Error("وقت الحضور يجب أن يكون قبل وقت الانصراف");
            }
        }

        const saved = await this.attendanceRepo.save(record);
        return this.formatAttendance(saved);
    }

    // 6. حذف سجل حضور - DELETE
    async deleteAttendance(attendanceId: number, nurseryId: number) {
        const record = await this.findAttendanceEntity(attendanceId, nurseryId);
        await this.attendanceRepo.remove(record);
        return { message: "تم حذف سجل الحضور بنجاح" };
    }
}
