import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import {
    createInvoice,
    getAllInvoices,
    getInvoicesByChild,
    getInvoiceById,
    updateInvoice,
    deleteInvoice
} from "../../controllers/nursery/childInvoice.controller";

const router = Router();

router.use(verifyNurseryStaff);

router.post("/", createInvoice);
router.get("/", getAllInvoices);
router.get("/child/:childId", getInvoicesByChild);
router.get("/:id", getInvoiceById);
router.put("/:id", updateInvoice);
router.delete("/:id", deleteInvoice);

export default router;