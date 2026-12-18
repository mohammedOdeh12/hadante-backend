import { Response } from "express";
import { ParentService } from "../../services/nursery/parent.service";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const parentService = new ParentService();

export const createParent = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح: لا توجد حضانة مرتبطة بحسابك");

        const newParent = await parentService.createParent(nurseryId, req.body);
        res.status(201).json({ success: true, data: newParent });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getParents = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const parents = await parentService.getParentsByNursery(nurseryId);
        res.status(200).json({ success: true, data: parents });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getParentById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const nurseryId = req.user?.nurseryId as number;
        const parent = await parentService.getParentById(Number(id), nurseryId);
        res.status(200).json({ success: true, data: parent });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateParent = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const nurseryId = req.user?.nurseryId as number;
        const updatedParent = await parentService.updateParent(Number(id), nurseryId, req.body);
        res.status(200).json({ success: true, data: updatedParent });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteParent = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const nurseryId = req.user?.nurseryId as number;
        const result = await parentService.deleteParent(Number(id), nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};