import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn
} from "typeorm";
import { Child } from "./Child";
import { Classroom } from "./Classroom";
import { Nursery } from "../Nursery";

export enum ChildMood {
    HAPPY = "happy",   // سعيد / نشيط
    CALM = "calm",     // هادئ
    TIRED = "tired",   // متعب / نعسان
    FUSSY = "fussy",   // متقلب المزاج / كثير البكاء
    SICK = "sick"      // مريض / متوعك
}

export type AiFollowUpLevel = "normal" | "watch" | "attention";
export type AiLikelihood = "low" | "medium" | "high";

export interface ReportAiInsights {
    followUpLevel: AiFollowUpLevel;
    confidenceNote: string;
    highlights: string[];
    patternsAndPredictions: {
        observation: string;
        likelihood: AiLikelihood;
        basis: string;
    }[];
    homeRecommendations: string[];
}

@Entity("child_daily_reports")
export class ChildDailyReport {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "date" })
    date!: string; // تاريخ التقرير (مثال: 2026-11-23)

    @Column({
        type: "enum",
        enum: ChildMood,
        default: ChildMood.HAPPY
    })
    mood!: ChildMood; // الحالة المزاجية للطفل

    @Column({ type: "jsonb", nullable: true })
    meals?: Record<string, any>; // تفاصيل الوجبات (مثال: { breakfast: "أكل الكل", lunch: "أكل النصف" })

     @Column({ type: "time", nullable: true })
    napStartTime?: string | null; // وقت بداية القيلولة (مثال: 12:30)

    @Column({ type: "time", nullable: true })
    napEndTime?: string | null; //

    @Column({ type: "int", default: 0 })
    diaperChanges!: number; // عدد مرات تغيير الحفاض أو دخول الحمام

    @Column({ type: "text", nullable: true })
    activities?: string; // ملخص الأنشطة التي شارك فيها الطفل اليوم

    @Column({ type: "text", nullable: true })
    notes?: string; // ملاحظات المعلمة العامة لولي الأمر

    @Column({ type: "text", nullable: true })
    suppliesNeeded?: string; // مستلزمات مطلوبة من الأهل (مثال: حفاضات، مناديل مبللة، غيار ملابس)

    @Column({ type: "text", nullable: true })
    aiSummary?: string | null; // الملخص الجاهز للعرض في تطبيق الأهل

    @Column({ type: "jsonb", nullable: true })
    aiInsights?: ReportAiInsights | null; // التحليل والتوقعات والمقترحات

    @Column({ type: "boolean", default: false })
    isAiApproved!: boolean; // لا يظهر التقرير الذكي للأهل قبل اعتماد المعلمة

    @Column({ type: "timestamp", nullable: true })
    aiGeneratedAt?: Date | null; // وقت آخر تحليل ذكي

    // ربط التقرير بالطفل
    @ManyToOne(() => Child, { onDelete: "CASCADE" })
    @JoinColumn({ name: "child_id" })
    child!: Child;

    // ربط التقرير بالصف تلقائياً لتسهيل الفلترة
    @ManyToOne(() => Classroom, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "classroom_id" })
    classroom?: Classroom;

    // ربط التقرير بالحضانة لعزل البيانات
    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
