import { Router } from "express";
// عدّل اسم ملف الـ middleware هنا فقط إذا كان مختلفاً عندك
import { verifyParent } from "../../middlewares/parent/authParent.middleware";
import {
    getMyChildrenReports,
    getChildReportsForParent,
    getReportByIdForParent,
} from "../../controllers/parent/parentDailyReport.controller";

const router = Router();

// حماية جميع مسارات التقارير لولي الأمر فقط
router.use(verifyParent);

router.get("/", getMyChildrenReports);
router.get("/child/:childId", getChildReportsForParent);
router.get("/:id", getReportByIdForParent);

export default router;
