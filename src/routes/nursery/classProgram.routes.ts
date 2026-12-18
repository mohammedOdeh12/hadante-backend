import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import { 
    createProgram, 
    getAllPrograms,
    getProgramsByClassroom, 
    getProgramById, 
    updateProgram, 
    deleteProgram 
} from "../../controllers/nursery/classProgram.controller";

const router = Router();

router.use(verifyNurseryStaff);

router.post("/", createProgram);
router.get("/", getAllPrograms);
router.get("/classroom/:classroomId", getProgramsByClassroom);
router.get("/:id", getProgramById);
router.put("/:id", updateProgram);
router.delete("/:id", deleteProgram);

export default router;