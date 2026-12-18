import { Request, Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";

// توسيع واجهة Request لتشمل بيانات المستخدم التي سنستخرجها من التوكن
export interface NurseryAuthRequest extends Request {
    user?: {
        userId: number;
        email: string;
        roleId: number;
        roleName: string;
        nurseryId: number;
        type: string;
    };
}

export const verifyNurseryStaff = (req: NurseryAuthRequest, res: Response, next: NextFunction): void => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            res.status(401).json({ success: false, message: "غير مصرح: يرجى تسجيل الدخول أولاً" });
            return;
        }

        const token = authHeader.split(" ")[1];
        const jwtSecret = process.env.JWT_SECRET || "default_secret_key";

        const decoded = jwt.verify(token, jwtSecret) as any;

        // التأكد من أن التوكن يتبع لموظف حضانة فعلاً وليس نوعاً آخر
        if (decoded.type !== "NURSERY_STAFF") {
            res.status(403).json({ success: false, message: "مرفوض: نوع التوكن غير صالح" });
            return;
        }

        // إرفاق بيانات التوكن بالطلب ليستخدمها الـ Controller
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: "غير مصرح: التوكن غير صالح أو منتهي الصلاحية" });
    }
};