import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Parent } from "./Parent";
import { Child } from "./Child";
import { Nursery } from "../Nursery";

export enum NotificationType {
    GENERAL = "general",                       // إشعار عام
    ATTENDANCE = "attendance",                 // الحضور والانصراف
    DAILY_REPORT = "daily_report",             // التقرير اليومي
    WEEKLY_OBSERVATION = "weekly_observation", // التقييم الأسبوعي
    BILLING = "billing",                       // الأقساط والاشتراكات
    GALLERY = "gallery"                        // الصور والأنشطة
}

export enum NotificationRecipientType {
    PARENT = "parent",           // ولي أمر محدد
    CHILD = "child",             // طفل محدد
    ALL_PARENTS = "all_parents"  // جميع أولياء الأمور في الحضانة
}

@Entity("notifications")
export class Notification {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 200 })
    title!: string; // عنوان الإشعار

    @Column({ type: "text" })
    body!: string; // نص الإشعار

    @Column({
        type: "enum",
        enum: NotificationType,
        default: NotificationType.GENERAL
    })
    type!: NotificationType; // تصنيف الإشعار

    @Column({
        type: "enum",
        enum: NotificationRecipientType,
        default: NotificationRecipientType.CHILD
    })
    recipientType!: NotificationRecipientType; // الفئة المستهدفة بالإشعار

    @Column({ type: "boolean", default: false })
    isRead!: boolean; // حالة القراءة

    @Column({ type: "timestamp", nullable: true })
    readAt?: Date | null; // وقت قراءة الإشعار

    @Column({ type: "jsonb", nullable: true })
    metadata?: Record<string, any> | null; // بيانات إضافية للتوجيه في التطبيق (مثل reportId أو invoiceId)

    // ربط الإشعار بولي أمر محدد
    @ManyToOne(() => Parent, { nullable: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "parent_id" })
    parent?: Parent | null;

    // ربط الإشعار بطفل محدد
    @ManyToOne(() => Child, { nullable: true, onDelete: "CASCADE" })
    @JoinColumn({ name: "child_id" })
    child?: Child | null;

    // ربط الإشعار بالحضانة لعزل البيانات
    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}