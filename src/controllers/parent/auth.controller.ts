import { Request, Response } from "express";
import { AppDataSource } from "../../config/database";
import { Parent } from "../../entities/nursery/Parent";
import * as bcrypt from "bcrypt";
import * as jwt from "jsonwebtoken";

export const parentLogin = async (req: Request, res: Response): Promise<void> => {
    try {
        // نطلب الهاتف والباسورد فقط
        const { phone, password } = req.body;

        if (!phone || !password) {
            res.status(400).json({ success: false, message: "الرجاء إدخال رقم الهاتف وكلمة المرور" });
            return;
        }

        const parentRepo = AppDataSource.getRepository(Parent);

        // البحث بناءً على الهاتف فقط مع جلب الحضانة والأطفال
        const parent = await parentRepo.findOne({
            where: { phone },
            relations: {
                nursery: true,
                children: true
            }
        });

        if (!parent) {
            res.status(401).json({ success: false, message: "رقم الهاتف أو كلمة المرور غير صحيحة" });
            return;
        }

        if (!parent.isActive) {
            res.status(403).json({ success: false, message: "حسابك غير مفعل، يرجى مراجعة إدارة الحضانة" });
            return;
        }

        // التحقق من ارتباط ولي الأمر بحضانة قبل إصدار التوكن
        if (!parent.nursery?.id) {
            res.status(403).json({ success: false, message: "الحساب غير مرتبط بأي حضانة" });
            return;
        }

        const isValidPassword = await bcrypt.compare(password, parent.password);
        if (!isValidPassword) {
            res.status(401).json({ success: false, message: "رقم الهاتف أو كلمة المرور غير صحيحة" });
            return;
        }

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            console.error("JWT_SECRET is missing in environment variables");
            res.status(500).json({ success: false, message: "خطأ في إعدادات الخادم" });
            return;
        }

        const tokenPayload = {
            parentId: parent.id,
            nurseryId: parent.nursery.id,
            type: "PARENT"
        };

        const token = jwt.sign(tokenPayload, jwtSecret, { expiresIn: "30d" });

        res.status(200).json({
            success: true,
            message: "تم تسجيل الدخول بنجاح",
            token,
            parent: {
                id: parent.id,
                firstName: parent.firstName,
                lastName: parent.lastName,
                phone: parent.phone,
                email: parent.email ?? null, // سيرجع null إذا لم يضفه الموظف
                nursery: {
                    id: parent.nursery.id,
                    name: parent.nursery.name
                },
                children: (parent.children ?? []).map((child) => ({
                    id: child.id,
                    firstName: child.firstName,
                    lastName: child.lastName
                }))
            }
        });

    } catch (error: any) {
        console.error("Parent Login Error:", error);
        res.status(500).json({ success: false, message: "حدث خطأ داخلي في الخادم" });
    }
};
