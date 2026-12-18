import { Response } from "express";
import { ClassroomService } from "../../services/nursery/classroom.service";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const classroomService = new ClassroomService();

export const createClassroom = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح: لا توجد حضانة مرتبطة بحسابك");

        const newClassroom = await classroomService.createClassroom(nurseryId, req.body); 
        res.status(201).json({ success: true, data: newClassroom });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getClassrooms = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const classrooms = await classroomService.getClassroomsByNursery(nurseryId);
        res.status(200).json({ success: true, data: classrooms });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getClassroomById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const nurseryId = req.user?.nurseryId as number;
        // التعديل هنا: تحويل id إلى رقم
        const classroom = await classroomService.getClassroomById(Number(id), nurseryId);
        res.status(200).json({ success: true, data: classroom });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateClassroom = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const nurseryId = req.user?.nurseryId as number;
        // التعديل هنا: تحويل id إلى رقم
        const updatedClassroom = await classroomService.updateClassroom(Number(id), nurseryId, req.body);
        res.status(200).json({ success: true, data: updatedClassroom });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteClassroom = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const nurseryId = req.user?.nurseryId as number;
        // التعديل هنا: تحويل id إلى رقم
        const result = await classroomService.deleteClassroom(Number(id), nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};