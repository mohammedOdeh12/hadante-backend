import { In, IsNull, LessThanOrEqual, MoreThanOrEqual } from "typeorm";
import { AppDataSource as db } from "../../config/database";
import { Parent } from "../../entities/nursery/Parent";
import { Child } from "../../entities/nursery/Child";
import { ChildAttendance } from "../../entities/nursery/ChildAttendance";
import { ChildWeeklyObservation } from "../../entities/nursery/ChildWeeklyObservation";
import { ClassProgramActivity } from "../../entities/nursery/ClassProgramActivity";
import { Announcement } from "../../entities/nursery/Announcement";
import { ChildInvoice } from "../../entities/nursery/ChildInvoice";

export class FamilyService {
    readonly nursery: { id: number };
    readonly ownership: { parent: { id: number }; nursery: { id: number } };

    constructor(parentId: number, nurseryId: number) {
        this.nursery = { id: nurseryId };
        this.ownership = { parent: { id: parentId }, nursery: this.nursery };
    }

    account() {
        return db.getRepository(Parent).findOne({
            where: { id: this.ownership.parent.id, nursery: { ...this.nursery, is_active: true }, isActive: true },
            relations: { nursery: true },
            select: {
                id: true, firstName: true, lastName: true, phone: true, email: true,
                nursery: { id: true, name: true, address: true, email: true, phone: true }
            }
        });
    }

    children(id?: number) {
        return db.getRepository(Child).find({
            where: id === undefined ? this.ownership : { ...this.ownership, id },
            relations: { classroom: { nursery: true } },
            select: {
                id: true, firstName: true, lastName: true, dateOfBirth: true, gender: true,
                classroom: { id: true, name: true, nursery: { id: true } }
            },
            order: { id: "ASC" }
        }).then(rows => rows.map(({ classroom, ...child }) => ({
            ...child,
            classroom: classroom?.nursery?.id === this.nursery.id
                ? { id: classroom.id, name: classroom.name } : null
        })));
    }

    attendance(date: string) {
        return db.getRepository(ChildAttendance).find({
            where: { nursery: this.nursery, child: this.ownership, date },
            relations: { child: true },
            select: { id: true, child: { id: true }, date: true, status: true, checkInTime: true, checkOutTime: true }
        });
    }

    weekly(childId: number, week: string) {
        return db.getRepository(ChildWeeklyObservation).find({
            where: { nursery: this.nursery, child: { ...this.ownership, id: childId },
                weekStartDate: LessThanOrEqual(week), weekEndDate: MoreThanOrEqual(week) },
            select: { id: true, weekStartDate: true, weekEndDate: true, socialSkills: true,
                cognitiveSkills: true, motorSkills: true, languageSkills: true, generalNotes: true }
        });
    }

    schedule(classroomId: number, date: string) {
        return db.getRepository(ClassProgramActivity).find({
            where: { nursery: this.nursery, classProgram: {
                nursery: this.nursery, classroom: { id: classroomId }, isActive: true,
                startDate: LessThanOrEqual(new Date(date)), endDate: MoreThanOrEqual(new Date(date))
            } },
            select: { id: true, name: true, dayOfWeek: true, startTime: true, endTime: true },
            order: { startTime: "ASC" }
        });
    }

    async announcements() {
        const children = await this.children();
        const rooms = children.flatMap(child => child.classroom ? [child.classroom.id] : []);
        return db.getRepository(Announcement).find({
            where: [
                { nursery: this.nursery, classroom: IsNull() },
                { nursery: this.nursery, classroom: { id: In(rooms) } }
            ],
            select: { id: true, title: true, content: true, type: true, createdAt: true, isPinned: true },
            order: { isPinned: "DESC", createdAt: "DESC" }
        });
    }

    invoices() {
        return db.getRepository(ChildInvoice).find({
            where: { nursery: this.nursery, child: this.ownership },
            relations: { child: true },
            select: { id: true, invoiceNumber: true, title: true, amount: true, status: true,
                dueDate: true, paidAt: true, child: { id: true, firstName: true, lastName: true } },
            order: { dueDate: "DESC" }
        });
    }
}
