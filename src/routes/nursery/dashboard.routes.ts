import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import { getNurseryDashboard } from "../../controllers/nursery/dashboard.controller";

const router = Router();

router.use(verifyNurseryStaff);

router.get("/", getNurseryDashboard);

export default router;