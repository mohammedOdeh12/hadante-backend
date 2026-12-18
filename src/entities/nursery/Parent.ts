import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from "typeorm";
import { Nursery } from "../Nursery";
import { Child } from "./Child";

@Entity("parents")
export class Parent {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 100 })
    firstName!: string;

    @Column({ type: "varchar", length: 100 })
    lastName!: string;

    @Column({ type: "varchar", length: 15, unique: true })
    phone!: string;

    @Column({ type: "varchar", length: 100, unique: true, nullable: true })
    email!: string;

    @Column({ type: "varchar", length: 100 })
    password!: string; // ضروري لتسجيل دخول الأب/الأم

    @Column({ type: "boolean", default: true })
    isActive!: boolean; // لتفعيل أو إيقاف حساب ولي الأمر

    // ربط ولي الأمر بالحضانة
    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    // ربط ولي الأمر بأطفاله
    @OneToMany(() => Child, (child) => child.parent)
    children!: Child[];

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}