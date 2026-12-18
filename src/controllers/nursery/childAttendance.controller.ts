import { Response } from "express";
import { ChildAttendanceService } from "../../services/nursery/childAttendance.service";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const attendanceService = new ChildAttendanceService();

export const recordAttendance = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const record = await attendanceService.recordAttendance(nurseryId, req.body);
        res.status(201).json({ success: true, data: record });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAllAttendances = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const { date, classroomId } = req.query;
        const records = await attendanceService.getAllAttendances(nurseryId, {
            date: date ? String(date) : undefined,
            classroomId: classroomId ? Number(classroomId) : undefined
        });

        res.status(200).json({ success: true, data: records });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAttendanceByChild = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { childId } = req.params;
        const records = await attendanceService.getAttendanceByChild(nurseryId, Number(childId));
        res.status(200).json({ success: true, data: records });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAttendanceById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const record = await attendanceService.getAttendanceById(Number(id), nurseryId);
        res.status(200).json({ success: true, data: record });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateAttendance = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const updatedRecord = await attendanceService.updateAttendance(Number(id), nurseryId, req.body);
        res.status(200).json({ success: true, data: updatedRecord });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteAttendance = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const result = await attendanceService.deleteAttendance(Number(id), nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};