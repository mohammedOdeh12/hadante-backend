import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from "typeorm";
import { Child } from "./Child";
import { Classroom } from "./Classroom";
import { Nursery } from "../Nursery";

export enum SocialSkillOption {
    EXCELLENT_INTERACTION = "يتفاعل بشكل ممتاز مع أقرانه ويشارك ألعابه",
    GOOD_COOPERATION = "يتعاون مع المعلمات ويلتزم بتعليمات الصف",
    GRADUAL_INTEGRATION = "يبدأ بالاندماج تدريجياً مع المجموعة ويحتاج لتشجيع بسيط",
    PREFERS_SOLO_PLAY = "يفضل اللعب الفردي حالياً ويحتاج لدعم في المشاركة الجماعية"
}

export enum CognitiveSkillOption {
    DISTINGUISHES_COLORS_SHAPES = "يميز الألوان الأساسية والأشكال الهندسية بسهولة",
    HIGH_FOCUS = "يُظهر تركيزاً عالياً واستيعاباً سريعاً للأنشطة التعليمية",
    GOOD_PROBLEM_SOLVING = "يحل الألغاز البسيطة ويربط الأشياء بشكل جيد",
    NEEDS_REINFORCEMENT = "يحتاج إلى تكرار ومتابعة إضافية لترسيخ المفاهيم الجديدة"
}

export enum MotorSkillOption {
    PENCIL_AND_COLORING = "تطور ملحوظ في مسك القلم والتلوين داخل الحدود",
    BALANCE_AND_MOVEMENT = "توازن ممتاز ونشاط ملحوظ في الألعاب الحركية والقفز",
    FINE_MOTOR_BLOCKS = "يتحكم بشكل جيد بالمكعبات والأدوات اليدوية الدقيقة",
    NEEDS_MOTOR_PRACTICE = "يحتاج إلى مزيد من التمارين لتقوية العضلات الدقيقة والتآزر البصري"
}

export enum LanguageSkillOption {
    CLEAR_SENTENCES = "يعبر عن احتياجاته بجمل واضحة ومفهومة",
    GROWING_VOCABULARY = "يكتسب مفردات جديدة باستمرار ويردد الأناشيد بطلاقة",
    GOOD_LISTENING = "يفهم التعليمات الموجهة إليه ويتجاوب مع الأسئلة البسيطة",
    NEEDS_SPEECH_ENCOURAGEMENT = "يستخدم كلمات مفردة ويحتاج لتشجيع مستمر على النطق والتعبير"
}

@Entity("child_weekly_observations")
export class ChildWeeklyObservation {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: "date" })
    weekStartDate!: string; // تاريخ بداية الأسبوع (مثال: 2026-11-22)

    @Column({ type: "date" })
    weekEndDate!: string; // تاريخ نهاية الأسبوع (مثال: 2026-11-26)

    @Column({ type: "varchar", length: 255, nullable: true })
    socialSkills?: SocialSkillOption | null; // خيار ثابت من القائمة المنسدلة

    @Column({ type: "varchar", length: 255, nullable: true })
    cognitiveSkills?: CognitiveSkillOption | null; // خيار ثابت من القائمة المنسدلة

    @Column({ type: "varchar", length: 255, nullable: true })
    motorSkills?: MotorSkillOption | null; // خيار ثابت من القائمة المنسدلة

    @Column({ type: "varchar", length: 255, nullable: true })
    languageSkills?: LanguageSkillOption | null; // خيار ثابت من القائمة المنسدلة

    @Column({ type: "text", nullable: true })
    generalNotes?: string | null ; // كتابة حرة لملاحظات وتوصيات المعلمة

    // ربط الملاحظة الأسبوعية بالطفل
    @ManyToOne(() => Child, { onDelete: "CASCADE" })
    @JoinColumn({ name: "child_id" })
    child!: Child;

    // ربط السجل بالصف تلقائياً لتسهيل الفلترة
    @ManyToOne(() => Classroom, { nullable: true, onDelete: "SET NULL" })
    @JoinColumn({ name: "classroom_id" })
    classroom?: Classroom | null;

    // ربط السجل بالحضانة لعزل البيانات
    @ManyToOne(() => Nursery, { onDelete: "CASCADE" })
    @JoinColumn({ name: "nursery_id" })
    nursery!: Nursery;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}