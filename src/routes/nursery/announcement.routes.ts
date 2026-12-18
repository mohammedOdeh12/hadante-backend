import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import {
    createAnnouncement,
    getAllAnnouncements,
    getAnnouncementsByClassroom,
    getAnnouncementById,
    updateAnnouncement,
    deleteAnnouncement
} from "../../controllers/nursery/announcement.controller";

const router = Router();

router.use(verifyNurseryStaff);

router.post("/", createAnnouncement);
router.get("/", getAllAnnouncements);
router.get("/classroom/:classroomId", getAnnouncementsByClassroom);
router.get("/:id", getAnnouncementById);
router.put("/:id", updateAnnouncement);
router.delete("/:id", deleteAnnouncement);

export default router;