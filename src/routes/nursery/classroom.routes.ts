import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import { 
    createClassroom, 
    getClassrooms, 
    getClassroomById, 
    updateClassroom, 
    deleteClassroom 
} from "../../controllers/nursery/classroom.controller";

const router = Router();

// تطبيق الحارس (Middleware) على جميع الروابط في هذا الملف
router.use(verifyNurseryStaff);

// GET: جلب جميع صفوف حضانة الموظف (حذفنا :nurseryId من الرابط لأنه أصبح يُقرأ من التوكن)
router.get("/", getClassrooms);

// GET: جلب صف معين
router.get("/:id", getClassroomById);

// POST: إضافة صف جديد
router.post("/", createClassroom);

// PUT: تعديل صف
router.put("/:id", updateClassroom);

// DELETE: حذف صف
router.delete("/:id", deleteClassroom);

export default router;