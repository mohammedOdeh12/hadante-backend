import { Response } from "express";
import { ChildWeeklyObservationService } from "../../services/nursery/childWeeklyObservation.service";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const observationService = new ChildWeeklyObservationService();

const parsePositiveId = (value: unknown, label: string): number => {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error(`${label} غير صالح`);
    }
    return parsed;
};

export const getObservationOptions = async (_req: NurseryAuthRequest, res: Response) => {
    try {
        const options = observationService.getObservationOptions();
        res.status(200).json({ success: true, data: options });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const createObservation = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const observation = await observationService.createObservation(nurseryId, {
            childId: req.body.childId,
            weekStartDate: req.body.weekStartDate,
            weekEndDate: req.body.weekEndDate,
            socialSkills: req.body.socialSkills,
            cognitiveSkills: req.body.cognitiveSkills,
            motorSkills: req.body.motorSkills,
            languageSkills: req.body.languageSkills,
            generalNotes: req.body.generalNotes,
        });
        res.status(201).json({ success: true, data: observation });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAllObservations = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const { weekStartDate, classroomId, childId } = req.query;
        const observations = await observationService.getAllObservations(nurseryId, {
            weekStartDate: weekStartDate ? String(weekStartDate) : undefined,
            classroomId: classroomId
                ? parsePositiveId(classroomId, "معرّف الصف")
                : undefined,
            childId: childId ? parsePositiveId(childId, "معرّف الطفل") : undefined,
        });

        res.status(200).json({ success: true, data: observations });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getObservationsByChild = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const childId = parsePositiveId(req.params.childId, "معرّف الطفل");
        const observations = await observationService.getObservationsByChild(
            nurseryId,
            childId
        );
        res.status(200).json({ success: true, data: observations });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getObservationById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        let observationId: number;
        try {
            observationId = parsePositiveId(req.params.id, "معرّف الملاحظة الأسبوعية");
        } catch (err: any) {
            return res.status(400).json({ success: false, message: err.message });
        }

        const observation = await observationService.getObservationById(
            observationId,
            nurseryId
        );
        res.status(200).json({ success: true, data: observation });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateObservation = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const observationId = parsePositiveId(req.params.id, "معرّف الملاحظة الأسبوعية");
        const updatedObservation = await observationService.updateObservation(
            observationId,
            nurseryId,
            {
                weekStartDate: req.body.weekStartDate,
                weekEndDate: req.body.weekEndDate,
                socialSkills: req.body.socialSkills,
                cognitiveSkills: req.body.cognitiveSkills,
                motorSkills: req.body.motorSkills,
                languageSkills: req.body.languageSkills,
                generalNotes: req.body.generalNotes,
            }
        );
        res.status(200).json({ success: true, data: updatedObservation });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteObservation = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const observationId = parsePositiveId(req.params.id, "معرّف الملاحظة الأسبوعية");
        const result = await observationService.deleteObservation(
            observationId,
            nurseryId
        );
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};
