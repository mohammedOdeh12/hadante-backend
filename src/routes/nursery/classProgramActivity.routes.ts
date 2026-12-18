import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import {
    createActivity,
    getAllActivities,
    getActivitiesByProgram,
    getActivityById,
    updateActivity,
    deleteActivity
} from "../../controllers/nursery/classProgramActivity.controller";

const router = Router();

router.use(verifyNurseryStaff);

router.post("/", createActivity);
router.get("/", getAllActivities);
router.get("/program/:programId", getActivitiesByProgram);
router.get("/:id", getActivityById);
router.put("/:id", updateActivity);
router.delete("/:id", deleteActivity);

export default router;