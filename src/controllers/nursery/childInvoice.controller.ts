import { Response } from "express";
import { ChildInvoiceService } from "../../services/nursery/childInvoice.service";
import { InvoiceStatus } from "../../entities/nursery/ChildInvoice";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const invoiceService = new ChildInvoiceService();

export const createInvoice = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const invoice = await invoiceService.createInvoice(nurseryId, req.body);
        res.status(201).json({ success: true, data: invoice });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAllInvoices = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const { status, childId } = req.query;
        const invoices = await invoiceService.getAllInvoices(nurseryId, {
            status: status ? (String(status) as InvoiceStatus) : undefined,
            childId: childId ? Number(childId) : undefined
        });

        res.status(200).json({ success: true, data: invoices });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getInvoicesByChild = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { childId } = req.params;
        const invoices = await invoiceService.getInvoicesByChild(nurseryId, Number(childId));
        res.status(200).json({ success: true, data: invoices });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getInvoiceById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const invoice = await invoiceService.getInvoiceById(Number(id), nurseryId);
        res.status(200).json({ success: true, data: invoice });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateInvoice = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const updatedInvoice = await invoiceService.updateInvoice(Number(id), nurseryId, req.body);
        res.status(200).json({ success: true, data: updatedInvoice });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteInvoice = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const { id } = req.params;
        const result = await invoiceService.deleteInvoice(Number(id), nurseryId);
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};