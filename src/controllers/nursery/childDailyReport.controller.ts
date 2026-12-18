import { Response } from "express";
import { ChildDailyReportService } from "../../services/nursery/childDailyReport.service";
import { AiReportService } from "../../services/nursery/aiReport.service";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const reportService = new ChildDailyReportService();
const aiReportService = new AiReportService();

export const createReport = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const report = await reportService.createReport(nurseryId, req.body);
        res.status(201).json({ success: true, data: report });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAllReports = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const { date, classroomId } = req.query;
        const reports = await reportService.getAllReports(nurseryId, {
            date: date ? String(date) : undefined,
            classroomId: classroomId ? Number(classroomId) : undefined
        });

        res.status(200).json({ success: true, data: reports });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getReportsByChild = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { childId } = req.params;
        const reports = await reportService.getReportsByChild(nurseryId, Number(childId));
        res.status(200).json({ success: true, data: reports });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getReportById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const report = await reportService.getReportById(Number(id), nurseryId);
        res.status(200).json({ success: true, data: report });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateReport = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const updatedReport = await reportService.updateReport(Number(id), nurseryId, req.body);
        res.status(200).json({ success: true, data: updatedReport });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteReport = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const result = await reportService.deleteReport(Number(id), nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// توليد التحليل الذكي وملخص الأهل للتقرير اليومي - POST /:id/ai-analyze
export const analyzeReportWithAi = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const reportId = Number(req.params.id);
        if (!Number.isInteger(reportId) || reportId <= 0) {
            throw new Error("معرّف التقرير غير صالح");
        }

        const report = await aiReportService.generateForReport(reportId, nurseryId);
        res.status(200).json({ success: true, data: report });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// اعتماد (أو تعديل ثم اعتماد) ملخص الـ AI للأهل - PATCH /:id/ai-approve
export const approveReportAi = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const reportId = Number(req.params.id);
        if (!Number.isInteger(reportId) || reportId <= 0) {
            throw new Error("معرّف التقرير غير صالح");
        }

        const editedSummary =
            typeof req.body?.aiSummary === "string" ? req.body.aiSummary : undefined;

        const report = await aiReportService.approveForParents(
            reportId,
            nurseryId,
            editedSummary
        );
        res.status(200).json({ success: true, data: report });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};
