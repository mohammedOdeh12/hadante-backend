import { AppDataSource } from "../../config/database";
import { ChildInvoice, InvoiceStatus, PaymentMethod } from "../../entities/nursery/ChildInvoice";
import { Child } from "../../entities/nursery/Child";
import { Nursery } from "../../entities/Nursery";

export class ChildInvoiceService {
    private invoiceRepo = AppDataSource.getRepository(ChildInvoice);
    private childRepo = AppDataSource.getRepository(Child);
    private nurseryRepo = AppDataSource.getRepository(Nursery);

    // 1. إصدار فاتورة جديدة لطفل - POST
    async createInvoice(
        nurseryId: number,
        data: {
            childId: number;
            title: string;
            amount: number;
            dueDate: string;
            invoiceNumber?: string;
            status?: InvoiceStatus;
            paymentMethod?: PaymentMethod;
            notes?: string;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        if (!data.childId || !data.title || data.amount === undefined || !data.dueDate) {
            throw new Error("رقم الطفل (childId)، البيان (title)، المبلغ (amount)، وتاريخ الاستحقاق (dueDate) حقول مطلوبة");
        }

        if (Number(data.amount) <= 0) {
            throw new Error("قيمة الفاتورة يجب أن تكون أكبر من صفر");
        }

        const child = await this.childRepo.findOneBy({
            id: data.childId,
            nursery: { id: nurseryId }
        });
        if (!child) throw new Error("الطفل غير موجود أو لا يتبع لهذه الحضانة");

        const generatedInvoiceNumber = data.invoiceNumber || `INV-${nurseryId}-${Date.now()}`;

        const existingNumber = await this.invoiceRepo.findOneBy({ invoiceNumber: generatedInvoiceNumber });
        if (existingNumber) {
            throw new Error("رقم الفاتورة مستخدم مسبقاً");
        }

        const status = data.status || InvoiceStatus.PENDING;

        const invoice = this.invoiceRepo.create({
            invoiceNumber: generatedInvoiceNumber,
            title: data.title,
            amount: Number(data.amount),
            dueDate: data.dueDate,
            status,
            paymentMethod: data.paymentMethod || null,
            paidAt: status === InvoiceStatus.PAID ? new Date() : null,
            notes: data.notes,
            child,
            nursery
        });

        return await this.invoiceRepo.save(invoice);
    }

    // 2. جلب جميع الفواتير في الحضانة (مع فلترة اختيارية بالحالة أو الطفل) - GET All
    async getAllInvoices(nurseryId: number, filters?: { status?: InvoiceStatus; childId?: number }) {
        const whereCondition: any = { nursery: { id: nurseryId } };

        if (filters?.status) {
            whereCondition.status = filters.status;
        }
        if (filters?.childId) {
            whereCondition.child = { id: filters.childId };
        }

        return await this.invoiceRepo.find({
            where: whereCondition,
            relations: { child: true },
            order: { dueDate: "DESC", createdAt: "DESC" }
        });
    }

    // 3. جلب فواتير طفل معين - GET By Child
    async getInvoicesByChild(nurseryId: number, childId: number) {
        return await this.invoiceRepo.find({
            where: { child: { id: childId }, nursery: { id: nurseryId } },
            order: { dueDate: "DESC", createdAt: "DESC" }
        });
    }

    // 4. جلب فاتورة معينة بالـ ID - GET By ID
    async getInvoiceById(invoiceId: number, nurseryId: number) {
        const invoice = await this.invoiceRepo.findOne({
            where: { id: invoiceId, nursery: { id: nurseryId } },
            relations: { child: true }
        });
        if (!invoice) throw new Error("الفاتورة غير موجودة أو لا تملك صلاحية الوصول إليها");
        return invoice;
    }

    // 5. تعديل فاتورة (أو تأكيد سدادها) - PUT
    async updateInvoice(
        invoiceId: number,
        nurseryId: number,
        data: {
            title?: string;
            amount?: number;
            dueDate?: string;
            status?: InvoiceStatus;
            paymentMethod?: PaymentMethod | null;
            notes?: string;
        }
    ) {
        const invoice = await this.getInvoiceById(invoiceId, nurseryId);

        if (data.amount !== undefined) {
            if (Number(data.amount) <= 0) {
                throw new Error("قيمة الفاتورة يجب أن تكون أكبر من صفر");
            }
            invoice.amount = Number(data.amount);
        }

        if (data.title) invoice.title = data.title;
        if (data.dueDate) invoice.dueDate = data.dueDate;
        if (data.paymentMethod !== undefined) invoice.paymentMethod = data.paymentMethod;
        if (data.notes !== undefined) invoice.notes = data.notes;

        if (data.status && data.status !== invoice.status) {
            invoice.status = data.status;
            if (data.status === InvoiceStatus.PAID) {
                invoice.paidAt = new Date();
            } else {
                invoice.paidAt = null;
            }
        }

        return await this.invoiceRepo.save(invoice);
    }

    // 6. حذف فاتورة - DELETE
    async deleteInvoice(invoiceId: number, nurseryId: number) {
        const invoice = await this.getInvoiceById(invoiceId, nurseryId);
        await this.invoiceRepo.remove(invoice);
        return { message: "تم حذف الفاتورة بنجاح" };
    }
}