import { Response } from "express";
import { AnnouncementService } from "../../services/nursery/announcement.service";
import { AnnouncementType } from "../../entities/nursery/Announcement";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const announcementService = new AnnouncementService();

export const createAnnouncement = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const announcement = await announcementService.createAnnouncement(nurseryId, req.body);
        res.status(201).json({ success: true, data: announcement });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAllAnnouncements = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const { classroomId, type } = req.query;
        const announcements = await announcementService.getAllAnnouncements(nurseryId, {
            classroomId: classroomId ? Number(classroomId) : undefined,
            type: type ? (String(type) as AnnouncementType) : undefined
        });

        res.status(200).json({ success: true, data: announcements });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAnnouncementsByClassroom = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { classroomId } = req.params;
        const announcements = await announcementService.getAnnouncementsByClassroom(nurseryId, Number(classroomId));
        res.status(200).json({ success: true, data: announcements });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAnnouncementById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const announcement = await announcementService.getAnnouncementById(Number(id), nurseryId);
        res.status(200).json({ success: true, data: announcement });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateAnnouncement = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const updatedAnnouncement = await announcementService.updateAnnouncement(Number(id), nurseryId, req.body);
        res.status(200).json({ success: true, data: updatedAnnouncement });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteAnnouncement = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const result = await announcementService.deleteAnnouncement(Number(id), nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};