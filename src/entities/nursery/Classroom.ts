import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from "typeorm";
import { Nursery } from "../Nursery";
import { Child } from "./Child";
import { ClassTeacher } from "./ClassTeacher";

@Entity("classrooms")
export class Classroom {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 100 })
    name!: string;

    @Column({ type: "int", nullable: true })
    capacity!: number;

    @Column({ type: "float", nullable: true })
    minAge!: number;

    @Column({ type: "float", nullable: true })
    maxAge!: number;

    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @OneToMany(() => Child, (child) => child.classroom)
    children!: Child[];

    // ربط الصف بالمعلمين المسؤولين
    @OneToMany(() => ClassTeacher, (classTeacher) => classTeacher.classroom)
    classTeachers!: ClassTeacher[];

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}