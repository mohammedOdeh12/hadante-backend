import { Response } from "express";
import { ClassProgramActivityService } from "../../services/nursery/classProgramActivity.service";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const activityService = new ClassProgramActivityService();

export const createActivity = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const activity = await activityService.createActivity(nurseryId, req.body);
        res.status(201).json({ success: true, data: activity });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAllActivities = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const activities = await activityService.getAllActivities(nurseryId);
        res.status(200).json({ success: true, data: activities });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getActivitiesByProgram = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { programId } = req.params;
        const activities = await activityService.getActivitiesByProgram(nurseryId, Number(programId));
        res.status(200).json({ success: true, data: activities });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getActivityById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const activity = await activityService.getActivityById(Number(id), nurseryId);
        res.status(200).json({ success: true, data: activity });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateActivity = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const updatedActivity = await activityService.updateActivity(Number(id), nurseryId, req.body);
        res.status(200).json({ success: true, data: updatedActivity });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteActivity = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const result = await activityService.deleteActivity(Number(id), nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};