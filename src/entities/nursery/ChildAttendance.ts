import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Child } from "./Child";
import { Classroom } from "./Classroom";
import { Nursery } from "../Nursery";

export enum AttendanceStatus {
    PRESENT = "present", // حاضر
    ABSENT = "absent",   // غائب
    LATE = "late",       // متأخر
    EXCUSED = "excused"  // غياب بعذر
}

@Entity("child_attendances")
export class ChildAttendance {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "date" })
    date!: string; // تاريخ اليوم (مثال: 2026-11-23)

    @Column({
        type: "enum",
        enum: AttendanceStatus,
        default: AttendanceStatus.PRESENT
    })
    status!: AttendanceStatus;

       @Column({ type: "time", nullable: true })
    checkInTime?: string | null; // وقت تسجيل حضور الطفل (مثال: 08:30)

    @Column({ type: "time", nullable: true })
    checkOutTime?: string | null;

    @Column({ type: "text", nullable: true })
    notes?: string | null;

    // ربط السجل بالطفل
    @ManyToOne(() => Child, { onDelete: "CASCADE" })
    @JoinColumn({ name: "child_id" })
    child!: Child;

    // ربط السجل بالصف (يُجلب تلقائياً من صف الطفل لتسهيل الفلترة)
    @ManyToOne(() => Classroom, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "classroom_id" })
    classroom?: Classroom | null;

    // ربط السجل بالحضانة لعزل البيانات
    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}