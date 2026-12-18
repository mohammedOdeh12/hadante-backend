import { Response } from "express";
import { NotificationService } from "../../services/nursery/notification.service";
import { NotificationType, NotificationRecipientType } from "../../entities/nursery/Notification";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const notificationService = new NotificationService();

export const createNotification = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const notification = await notificationService.createNotification(nurseryId, req.body);
        res.status(201).json({ success: true, data: notification });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAllNotifications = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const { recipientType, type, isRead, parentId, childId } = req.query;
        const notifications = await notificationService.getAllNotifications(nurseryId, {
            recipientType: recipientType ? (String(recipientType) as NotificationRecipientType) : undefined,
            type: type ? (String(type) as NotificationType) : undefined,
            isRead: isRead !== undefined ? isRead === "true" : undefined,
            parentId: parentId ? Number(parentId) : undefined,
            childId: childId ? Number(childId) : undefined
        });

        res.status(200).json({ success: true, data: notifications });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getNotificationsByParent = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { parentId } = req.params;
        const notifications = await notificationService.getNotificationsByParent(nurseryId, Number(parentId));
        res.status(200).json({ success: true, data: notifications });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getNotificationsByChild = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { childId } = req.params;
        const notifications = await notificationService.getNotificationsByChild(nurseryId, Number(childId));
        res.status(200).json({ success: true, data: notifications });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getNotificationById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const notification = await notificationService.getNotificationById(Number(id), nurseryId);
        res.status(200).json({ success: true, data: notification });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const markAsRead = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const notification = await notificationService.markAsRead(Number(id), nurseryId);
        res.status(200).json({ success: true, data: notification });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const markAllParentNotificationsAsRead = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { parentId } = req.params;
        const result = await notificationService.markAllParentNotificationsAsRead(nurseryId, Number(parentId));
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const updateNotification = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const updated = await notificationService.updateNotification(Number(id), nurseryId, req.body);
        res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteNotification = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const result = await notificationService.deleteNotification(Number(id), nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};