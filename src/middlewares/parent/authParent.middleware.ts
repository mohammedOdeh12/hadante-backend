import { Request, Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";

// توسيع واجهة Request لتشمل بيانات ولي الأمر المستخرجة من التوكن
export interface ParentAuthRequest extends Request {
    parent?: {
        parentId: number;
        nurseryId: number;
        type: string;
    };
}

export const verifyParent = (req: ParentAuthRequest, res: Response, next: NextFunction): void => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            res.status(401).json({ success: false, message: "غير مصرح: يرجى تسجيل الدخول أولاً" });
            return;
        }

        const token = authHeader.split(" ")[1];
        const jwtSecret = process.env.JWT_SECRET || "default_secret_key";
        const decoded = jwt.verify(token, jwtSecret) as any;

        // التأكد من أن التوكن خاص بولي أمر فقط
        if (decoded.type !== "PARENT") {
            res.status(403).json({ success: false, message: "مرفوض: هذا المسار مخصص لأولياء الأمور فقط" });
            return;
        }

        req.parent = decoded;
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: "غير مصرح: التوكن غير صالح أو منتهي الصلاحية" });
    }
};