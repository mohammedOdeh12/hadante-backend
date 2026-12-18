import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    OneToMany,
    JoinColumn,
} from "typeorm";
import { Child } from "./Child";
import { Classroom } from "./Classroom";
import { Nursery } from "../Nursery";
import { ChildMedia } from "./ChildMedia";

@Entity("child_media_albums")
export class ChildMediaAlbum {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 150, nullable: true })
    title?: string | null;

    @Column({ type: "text", nullable: true })
    caption?: string | null;

    @Column({ type: "date" })
    date!: string;

    // ربط الألبوم بطفل محدد (للألبومات الخاصة)
    @ManyToOne(() => Child, { nullable: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "child_id" })
    child?: Child | null;

    // ربط الألبوم بصف محدد (للألبومات الجماعية)
    @ManyToOne(() => Classroom, { nullable: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "classroom_id" })
    classroom?: Classroom | null;

    // عزل بيانات الحضانة
    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @OneToMany(() => ChildMedia, (media) => media.album)
    items!: ChildMedia[];

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
