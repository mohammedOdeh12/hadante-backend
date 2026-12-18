import { Response } from "express";
import { ParentDailyReportService } from "../../services/parent/parentDailyReport.service";
// عدّل اسم ملف الـ middleware هنا فقط إذا كان مختلفاً عندك
import { ParentAuthRequest } from "../../middlewares/parent/authParent.middleware";

const parentReportService = new ParentDailyReportService();

// 1. جلب جميع تقارير أبناء ولي الأمر (مع فلترة اختيارية بالتاريخ ?date=YYYY-MM-DD)
export const getMyChildrenReports = async (req: ParentAuthRequest, res: Response) => {
    try {
        const parentId = req.parent?.parentId;
        const nurseryId = req.parent?.nurseryId;
        if (!parentId || !nurseryId) {
            res.status(401).json({ success: false, message: "غير مصرح" });
            return;
        }

        const date = req.query.date ? String(req.query.date) : undefined;
        const reports = await parentReportService.getMyChildrenReports(
            parentId,
            nurseryId,
            { date }
        );

        res.status(200).json({ success: true, data: reports });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// 2. جلب تقارير طفل محدد تابع لولي الأمر
export const getChildReportsForParent = async (req: ParentAuthRequest, res: Response) => {
    try {
        const parentId = req.parent?.parentId;
        const nurseryId = req.parent?.nurseryId;
        if (!parentId || !nurseryId) {
            res.status(401).json({ success: false, message: "غير مصرح" });
            return;
        }

        const childId = Number(req.params.childId);
        if (!Number.isInteger(childId) || childId <= 0) {
            throw new Error("معرّف الطفل غير صالح");
        }

        const date = req.query.date ? String(req.query.date) : undefined;
        const reports = await parentReportService.getReportsByChild(
            parentId,
            nurseryId,
            childId,
            { date }
        );

        res.status(200).json({ success: true, data: reports });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// 3. جلب تقرير واحد بالتفصيل بالـ ID
export const getReportByIdForParent = async (req: ParentAuthRequest, res: Response) => {
    try {
        const parentId = req.parent?.parentId;
        const nurseryId = req.parent?.nurseryId;
        if (!parentId || !nurseryId) {
            res.status(401).json({ success: false, message: "غير مصرح" });
            return;
        }

        const reportId = Number(req.params.id);
        if (!Number.isInteger(reportId) || reportId <= 0) {
            throw new Error("معرّف التقرير غير صالح");
        }

        const report = await parentReportService.getReportById(
            reportId,
            parentId,
            nurseryId
        );

        res.status(200).json({ success: true, data: report });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};
