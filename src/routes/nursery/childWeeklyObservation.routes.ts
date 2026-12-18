import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import {
    getObservationOptions,
    createObservation,
    getAllObservations,
    getObservationsByChild,
    getObservationById,
    updateObservation,
    deleteObservation
} from "../../controllers/nursery/childWeeklyObservation.controller";

const router = Router();

router.use(verifyNurseryStaff);

router.get("/options", getObservationOptions);
router.post("/", createObservation);
router.get("/", getAllObservations);
router.get("/child/:childId", getObservationsByChild);
router.get("/:id", getObservationById);
router.put("/:id", updateObservation);
router.delete("/:id", deleteObservation);

export default router;