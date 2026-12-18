import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Classroom } from "./Classroom";
import { Nursery } from "../Nursery";

export enum AnnouncementType {
    GENERAL = "general", // إعلان عام
    EVENT = "event",     // فعالية أو رحلة
    HOLIDAY = "holiday", // عطلة رسمية
    URGENT = "urgent"    // تنبيه عاجل
}

@Entity("announcements")
export class Announcement {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 200 })
    title!: string; // عنوان الإعلان

    @Column({ type: "text" })
    content!: string; // نص وتفاصيل الإعلان

    @Column({
        type: "enum",
        enum: AnnouncementType,
        default: AnnouncementType.GENERAL
    })
    type!: AnnouncementType; // تصنيف الإعلان

    @Column({ type: "boolean", default: false })
    isPinned!: boolean; // تثبيت الإعلان في أعلى القائمة

    // ربط الإعلان بصف معين (اختياري: إذا كان null فالإعلان موجه لجميع أهالي الحضانة)
    @ManyToOne(() => Classroom, { nullable: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "classroom_id" })
    classroom?: Classroom | null;

    // ربط الإعلان بالحضانة لعزل البيانات
    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}