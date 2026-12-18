import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import {
    recordAttendance,
    getAllAttendances,
    getAttendanceByChild,
    getAttendanceById,
    updateAttendance,
    deleteAttendance
} from "../../controllers/nursery/childAttendance.controller";

const router = Router();

router.use(verifyNurseryStaff);

router.post("/", recordAttendance);
router.get("/", getAllAttendances);
router.get("/child/:childId", getAttendanceByChild);
router.get("/:id", getAttendanceById);
router.put("/:id", updateAttendance);
router.delete("/:id", deleteAttendance);

export default router;