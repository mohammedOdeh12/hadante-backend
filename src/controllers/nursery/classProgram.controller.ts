import { Response } from "express";
import { ClassProgramService } from "../../services/nursery/classProgram.service";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const classProgramService = new ClassProgramService();

export const createProgram = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const program = await classProgramService.createProgram(nurseryId, req.body);
        res.status(201).json({ success: true, data: program });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};


export const getAllPrograms = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const programs = await classProgramService.getAllPrograms(nurseryId);
        res.status(200).json({ success: true, data: programs });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getProgramsByClassroom = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { classroomId } = req.params;
        const programs = await classProgramService.getProgramsByClassroom(nurseryId, Number(classroomId));
        res.status(200).json({ success: true, data: programs });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getProgramById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const program = await classProgramService.getProgramById(Number(id), nurseryId);
        res.status(200).json({ success: true, data: program });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateProgram = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const updatedProgram = await classProgramService.updateProgram(Number(id), nurseryId, req.body);
        res.status(200).json({ success: true, data: updatedProgram });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteProgram = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const result = await classProgramService.deleteProgram(Number(id), nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};