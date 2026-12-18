import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Classroom } from "./Classroom";
import { Nursery } from "../Nursery";

@Entity("class_programs")
export class ClassProgram {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 100 })
    name!: string; // اسم البرنامج (مثال: البرنامج الصيفي)

    @Column({ type: "text", nullable: true })
    description!: string; // وصف تفصيلي للبرنامج

    @Column({ type: "date" })
    startDate!: Date;

    @Column({ type: "date" })
    endDate!: Date;

    @Column({ default: true , type: "boolean" })
    isActive!: boolean;

    @ManyToOne(() => Classroom, { onDelete: "CASCADE" })
    @JoinColumn({ name: "classroom_id" })
    classroom!: Classroom;

    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}