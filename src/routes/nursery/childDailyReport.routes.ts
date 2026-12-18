import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import {
    createReport,
    getAllReports,
    getReportsByChild,
    getReportById,
    updateReport,
    deleteReport,
    analyzeReportWithAi,
    approveReportAi
} from "../../controllers/nursery/childDailyReport.controller";

const router = Router();

router.use(verifyNurseryStaff);

router.post("/", createReport);
router.get("/", getAllReports);
router.get("/child/:childId", getReportsByChild);

// مسارات الذكاء الاصطناعي (قبل /:id)
router.post("/:id/ai-analyze", analyzeReportWithAi);
router.patch("/:id/ai-approve", approveReportAi);

router.get("/:id", getReportById);
router.put("/:id", updateReport);
router.delete("/:id", deleteReport);

export default router;
