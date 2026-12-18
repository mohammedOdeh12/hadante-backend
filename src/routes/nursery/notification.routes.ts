import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import {
    createNotification,
    getAllNotifications,
    getNotificationsByParent,
    getNotificationsByChild,
    getNotificationById,
    markAsRead,
    markAllParentNotificationsAsRead,
    updateNotification,
    deleteNotification
} from "../../controllers/nursery/notification.controller";

const router = Router();

router.use(verifyNurseryStaff);

router.post("/", createNotification);
router.get("/", getAllNotifications);
router.get("/parent/:parentId", getNotificationsByParent);
router.get("/child/:childId", getNotificationsByChild);
router.patch("/parent/:parentId/read-all", markAllParentNotificationsAsRead);
router.patch("/:id/read", markAsRead);
router.get("/:id", getNotificationById);
router.put("/:id", updateNotification);
router.delete("/:id", deleteNotification);

export default router;