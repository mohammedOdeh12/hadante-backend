import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { ClassProgram } from "./ClassProgram";
import { Nursery } from "../Nursery";

@Entity("class_program_activities")
export class ClassProgramActivity {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 150 })
    name!: string; // اسم النشاط (مثال: حصة الرسم، وقت القصة)

    @Column({ type: "text", nullable: true })
    description?: string; // تفاصيل النشاط

    @Column({ type: "varchar", length: 20 })
    dayOfWeek!: string; // يوم النشاط (مثال: Sunday, Monday أو الأحد)

    @Column({ type: "time" })
    startTime!: string; // وقت البداية (مثال: 09:00)

    @Column({ type: "time" })
    endTime!: string; // وقت النهاية (مثال: 10:00)

    // ربط النشاط بالبرنامج الدراسي
    @ManyToOne(() => ClassProgram, { onDelete: "CASCADE" })
    @JoinColumn({ name: "class_program_id" })
    classProgram!: ClassProgram;

    // ربط النشاط بالحضانة لعزل البيانات
    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}