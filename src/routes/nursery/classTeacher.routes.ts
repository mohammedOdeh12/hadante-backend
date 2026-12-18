import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import {
    assignTeacher,
    getAllAssignments,
    getAssignmentById,
    getTeachersByClassroom,
    getNurseryTeachers,
    updateAssignment,
    removeTeacher,
} from "../../controllers/nursery/classTeacher.controller";

const router = Router();

// الحماية للموظفين فقط
router.use(verifyNurseryStaff);

// المسارات الثابتة أولاً قبل /:id
router.get("/teachers", getNurseryTeachers);
router.get("/classroom/:classroomId", getTeachersByClassroom);

router.get("/", getAllAssignments);
router.post("/", assignTeacher);
router.get("/:id", getAssignmentById);
router.put("/:id", updateAssignment);
router.delete("/:id", removeTeacher);

export default router;
