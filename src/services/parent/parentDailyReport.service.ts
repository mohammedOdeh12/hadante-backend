import { AppDataSource } from "../../config/database";
import { ChildDailyReport } from "../../entities/nursery/ChildDailyReport";
import { Child } from "../../entities/nursery/Child";

export class ParentDailyReportService {
    private reportRepo = AppDataSource.getRepository(ChildDailyReport);
    private childRepo = AppDataSource.getRepository(Child);

    // تجهيز شكل التقرير لولي الأمر وإخفاء مسودة الـ AI قبل الاعتماد
    private formatReportForParent(report: ChildDailyReport) {
        const isApproved = Boolean(report.isAiApproved);

        return {
            id: report.id,
            date: report.date,
            mood: report.mood,
            meals: report.meals ?? null,
            napStartTime: report.napStartTime ?? null,
            napEndTime: report.napEndTime ?? null,
            diaperChanges: report.diaperChanges,
            activities: report.activities ?? null,
            notes: report.notes ?? null,
            suppliesNeeded: report.suppliesNeeded ?? null,
            child: report.child
                ? {
                      id: report.child.id,
                      firstName: report.child.firstName,
                      lastName: report.child.lastName,
                  }
                : undefined,
            classroom: report.classroom
                ? {
                      id: report.classroom.id,
                      name: report.classroom.name,
                  }
                : null,
            isAiApproved: isApproved,
            aiSummary: isApproved ? (report.aiSummary ?? null) : null,
            aiInsights: isApproved ? (report.aiInsights ?? null) : null,
            aiGeneratedAt: isApproved ? (report.aiGeneratedAt ?? null) : null,
            createdAt: report.createdAt,
            updatedAt: report.updatedAt,
        };
    }

    // 1. جلب جميع تقارير أبناء ولي الأمر (مع فلترة اختيارية بالتاريخ)
    async getMyChildrenReports(
        parentId: number,
        nurseryId: number,
        filters?: { date?: string }
    ) {
        const whereCondition: any = {
            child: { parent: { id: parentId } },
            nursery: { id: nurseryId },
        };

        if (filters?.date) {
            whereCondition.date = filters.date;
        }

        const reports = await this.reportRepo.find({
            where: whereCondition,
            relations: { child: true, classroom: true },
            order: { date: "DESC", createdAt: "DESC" },
        });

        return reports.map((report) => this.formatReportForParent(report));
    }

    // 2. جلب تقارير طفل محدد (بعد التأكد أنه ابن ولي الأمر نفسه)
    async getReportsByChild(
        parentId: number,
        nurseryId: number,
        childId: number,
        filters?: { date?: string }
    ) {
        const child = await this.childRepo.findOne({
            where: {
                id: childId,
                parent: { id: parentId },
                nursery: { id: nurseryId },
            },
        });

        if (!child) {
            throw new Error("الطفل غير موجود أو لا تملك صلاحية عرض تقاريره");
        }

        const whereCondition: any = {
            child: { id: childId },
            nursery: { id: nurseryId },
        };

        if (filters?.date) {
            whereCondition.date = filters.date;
        }

        const reports = await this.reportRepo.find({
            where: whereCondition,
            relations: { child: true, classroom: true },
            order: { date: "DESC", createdAt: "DESC" },
        });

        return reports.map((report) => this.formatReportForParent(report));
    }

    // 3. جلب تقرير واحد بالتفصيل بالـ ID
    async getReportById(reportId: number, parentId: number, nurseryId: number) {
        const report = await this.reportRepo.findOne({
            where: {
                id: reportId,
                child: { parent: { id: parentId } },
                nursery: { id: nurseryId },
            },
            relations: { child: true, classroom: true },
        });

        if (!report) {
            throw new Error("التقرير غير موجود أو لا تملك صلاحية الوصول إليه");
        }

        return this.formatReportForParent(report);
    }
}
