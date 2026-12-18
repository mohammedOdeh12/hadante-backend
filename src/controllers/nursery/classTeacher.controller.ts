import { Response } from "express";
import { ClassTeacherService } from "../../services/nursery/classTeacher.service";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const classTeacherService = new ClassTeacherService();

export const assignTeacher = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { teacherId, classroomId } = req.body;
        const assignment = await classTeacherService.assignTeacher(nurseryId, teacherId, classroomId);
        res.status(201).json({ success: true, data: assignment });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAllAssignments = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const assignments = await classTeacherService.getAllAssignments(nurseryId);
        res.status(200).json({ success: true, data: assignments });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAssignmentById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const assignment = await classTeacherService.getAssignmentById(Number(id), nurseryId);
        res.status(200).json({ success: true, data: assignment });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const getTeachersByClassroom = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { classroomId } = req.params;
        const teachers = await classTeacherService.getTeachersByClassroom(nurseryId, Number(classroomId));
        res.status(200).json({ success: true, data: teachers });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getNurseryTeachers = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const teachers = await classTeacherService.getNurseryTeachers(nurseryId);
        res.status(200).json({ success: true, data: teachers });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const updateAssignment = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const updatedAssignment = await classTeacherService.updateAssignment(Number(id), nurseryId, req.body);
        res.status(200).json({ success: true, data: updatedAssignment });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const removeTeacher = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const result = await classTeacherService.removeTeacher(Number(id), nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};
