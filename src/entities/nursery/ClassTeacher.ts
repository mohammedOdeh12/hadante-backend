import { Entity, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { User } from "../User";
import { Classroom } from "./Classroom";
import { Nursery } from "../Nursery";

@Entity("class_teachers")
export class ClassTeacher {
    @PrimaryGeneratedColumn()
    id!: number;

    @ManyToOne(() => User, { onDelete: "CASCADE" })
    @JoinColumn({ name: "teacher_id" })
    teacher!: User;

    @ManyToOne(() => Classroom, (classroom) => classroom.classTeachers, { onDelete: "CASCADE" })
    @JoinColumn({ name: "classroom_id" })
    classroom!: Classroom;

    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @CreateDateColumn()
    createdAt!: Date;
}