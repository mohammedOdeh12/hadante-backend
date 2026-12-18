import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Child } from "./Child";
import { Nursery } from "../Nursery";

export enum InvoiceStatus {
    PENDING = "pending",     // قيد الانتظار
    PAID = "paid",           // مدفوعة
    OVERDUE = "overdue",     // متأخرة السداد
    CANCELLED = "cancelled"  // ملغاة
}

export enum PaymentMethod {
    CASH = "cash",                   // نقداً
    CARD = "card",                   // بطاقة بنكية
    BANK_TRANSFER = "bank_transfer", // تحويل بنكي
    CLIQ = "cliq",                   // كليك (CliQ)
    OTHER = "other"                  // أخرى
}

@Entity("child_invoices")
export class ChildInvoice {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "varchar", length: 50, unique: true })
    invoiceNumber!: string; // رقم الفاتورة (يُولد تلقائياً أو يُدخل يدوياً)

    @Column({ type: "varchar", length: 150 })
    title!: string; // بيان الفاتورة (مثال: قسط شهر نوفمبر 2026)

    @Column({ type: "decimal", precision: 10, scale: 2 })
    amount!: number; // قيمة الفاتورة

    @Column({ type: "date" })
    dueDate!: string; // تاريخ الاستحقاق (مثال: 2026-11-30)

    @Column({
        type: "enum",
        enum: InvoiceStatus,
        default: InvoiceStatus.PENDING
    })
    status!: InvoiceStatus; // حالة الفاتورة

    @Column({
        type: "enum",
        enum: PaymentMethod,
        nullable: true
    })
    paymentMethod?: PaymentMethod | null; // طريقة الدفع عند السداد

    @Column({ type: "timestamp", nullable: true })
    paidAt?: Date | null; // تاريخ ووقت السداد الفعلي

    @Column({ type: "text", nullable: true })
    notes?: string; // ملاحظات إضافية

    // ربط الفاتورة بالطفل
    @ManyToOne(() => Child, { onDelete: "CASCADE" })
    @JoinColumn({ name: "child_id" })
    child!: Child;

    // ربط الفاتورة بالحضانة لعزل البيانات
    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}