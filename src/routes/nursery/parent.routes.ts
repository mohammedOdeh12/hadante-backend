import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import { 
    createParent, 
    getParents, 
    getParentById, 
    updateParent, 
    deleteParent 
} from "../../controllers/nursery/parent.controller";

const router = Router();

// تطبيق حارس الصلاحيات (للتأكد أن من يقوم بالعملية هو موظف حضانة مصرح له)
router.use(verifyNurseryStaff);

router.get("/", getParents);
router.get("/:id", getParentById);
router.post("/", createParent);
router.put("/:id", updateParent);
router.delete("/:id", deleteParent);

export default router;