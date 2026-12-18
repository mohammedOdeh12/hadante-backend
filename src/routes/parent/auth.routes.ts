import { Router } from "express";
import { parentLogin } from "../../controllers/parent/auth.controller";

const router = Router();

// POST: تسجيل الدخول لولي الأمر (تطبيق الموبايل)
router.post("/login", parentLogin);

export default router;