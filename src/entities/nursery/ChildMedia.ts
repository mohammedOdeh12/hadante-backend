import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Child } from "./Child";
import { Classroom } from "./Classroom";
import { Nursery } from "../Nursery";
import { ChildMediaAlbum } from "./ChildMediaAlbum";

export enum ChildMediaType {
    IMAGE = "image",
    VIDEO = "video"
}

@Entity("child_media")
export class ChildMedia {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "text" })
    mediaUrl!: string; // رابط الصورة أو الفيديو مباشرة

    @Column({
        type: "enum",
        enum: ChildMediaType,
        default: ChildMediaType.IMAGE
    })
    mediaType!: ChildMediaType; // نوع الملف (image أو video)

    @Column({ type: "varchar", length: 150, nullable: true })
    title?: string | null; // عنوان الصورة أو النشاط

    @Column({ type: "text", nullable: true })
    caption?: string | null; // وصف أو تعليق المعلمة

    @Column({ type: "date" })
    date!: string; // تاريخ النشاط (مثال: 2026-11-24)

    // ربط الصورة بطفل معين (اختياري: للصور الخاصة بالطفل)
    @ManyToOne(() => Child, { nullable: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "child_id" })
    child?: Child | null;

    // ربط الصورة بصف معين (اختياري: للصور الجماعية للصف)
    @ManyToOne(() => Classroom, { nullable: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "classroom_id" })
    classroom?: Classroom | null;

    // ربط السجل بالحضانة لعزل البيانات
    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

        @ManyToOne(() => ChildMediaAlbum, (album) => album.items, {
        nullable: true,
        onDelete: "CASCADE",
    })
    @JoinColumn({ name: "album_id" })
    album?: ChildMediaAlbum | null;


    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}