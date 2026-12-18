import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import { 
    createChild, 
    getChildren, 
    getChildById, 
    updateChild, 
    deleteChild 
} from "../../controllers/nursery/child.controller";

const router = Router();

// تطبيق الحارس (Middleware) على جميع الروابط
router.use(verifyNurseryStaff);

router.get("/", getChildren);
router.get("/:id", getChildById);
router.post("/", createChild);
router.put("/:id", updateChild);
router.delete("/:id", deleteChild);

export default router;