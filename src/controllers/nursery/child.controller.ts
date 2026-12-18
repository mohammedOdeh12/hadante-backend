import { Response } from "express";
import { ChildService } from "../../services/nursery/child.service";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const childService = new ChildService();

export const createChild = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح: لا توجد حضانة مرتبطة بحسابك");

        const newChild = await childService.createChild(nurseryId, req.body);
        res.status(201).json({ success: true, data: newChild });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "حدث خطأ أثناء إضافة الطفل";
        res.status(400).json({ success: false, message });
    }
};

export const getChildren = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const children = await childService.getChildrenByNursery(nurseryId);
        res.status(200).json({ success: true, data: children });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "حدث خطأ أثناء جلب الأطفال";
        res.status(400).json({ success: false, message });
    }
};

export const getChildById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const childId = Number(req.params.id);
        if (Number.isNaN(childId)) throw new Error("معرّف الطفل غير صالح");

        const child = await childService.getChildById(childId, nurseryId);
        res.status(200).json({ success: true, data: child });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "الطفل غير موجود";
        res.status(404).json({ success: false, message });
    }
};

export const updateChild = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const childId = Number(req.params.id);
        if (Number.isNaN(childId)) throw new Error("معرّف الطفل غير صالح");

        const updatedChild = await childService.updateChild(childId, nurseryId, req.body);
        res.status(200).json({ success: true, data: updatedChild });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "حدث خطأ أثناء تعديل بيانات الطفل";
        res.status(400).json({ success: false, message });
    }
};

export const deleteChild = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const childId = Number(req.params.id);
        if (Number.isNaN(childId)) throw new Error("معرّف الطفل غير صالح");

        const result = await childService.deleteChild(childId, nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "حدث خطأ أثناء حذف الطفل";
        res.status(400).json({ success: false, message });
    }
};