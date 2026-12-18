import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Nursery } from "../Nursery";
import { Parent } from "./Parent";
import { Classroom } from "./Classroom";

export enum ChildStatus {
    ACTIVE = "active",
    INACTIVE = "inactive",
    EXPIRED = "expired"
}

@Entity("children")
export class Child {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 100 })
    firstName!: string;

    @Column({ type: "varchar", length: 100 })
    lastName!: string;

    @Column({ type: "date", nullable: true })
    dateOfBirth!: Date;

    @Column({ type: "varchar", length: 50, nullable: true })
    gender!: string; // Male / Female

    @Column({ type: "varchar", length: 20, default: ChildStatus.ACTIVE })
    status!: ChildStatus;

    @ManyToOne(() => Parent, (parent) => parent.children, { onDelete: "CASCADE" })
    @JoinColumn({ name: "parent_id" })
    parent!: Parent;

    @ManyToOne(() => Classroom, (classroom) => classroom.children, { onDelete: "SET NULL", nullable: true })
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