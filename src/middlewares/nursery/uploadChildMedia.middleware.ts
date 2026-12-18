import crypto from "crypto";
import fs from "fs";
import path from "path";
import multer from "multer";
import { Request, Response, NextFunction } from "express";

const uploadDir = path.join(process.cwd(), "uploads", "child-media");
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 ميجابايت لكل ملف
export const MAX_FILES_PER_BATCH = 15;

// إنشاء المجلد تلقائياً إذا لم يكن موجوداً
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const ALLOWED_MIME_TO_EXT: Record<string, string[]> = {
    "image/jpeg": [".jpg", ".jpeg"],
    "image/jpg": [".jpg", ".jpeg"],
    "image/png": [".png"],
    "image/webp": [".webp"],
    "image/gif": [".gif"],
    "video/mp4": [".mp4", ".m4v"],
    "video/mpeg": [".mpeg", ".mpg"],
    "video/quicktime": [".mov"],
    "video/webm": [".webm"],
    "video/x-msvideo": [".avi"],
};

const isAllowedMime = (mime: string) =>
    Object.prototype.hasOwnProperty.call(ALLOWED_MIME_TO_EXT, mime);

const resolveSafeExtension = (file: Express.Multer.File): string => {
    const mime = file.mimetype.toLowerCase();
    if (!isAllowedMime(mime)) return "";
    const allowedExts = ALLOWED_MIME_TO_EXT[mime];
    const originalExt = path.extname(file.originalname).toLowerCase();
    return allowedExts.includes(originalExt) ? originalExt : allowedExts[0];
};

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
        const safeExt = resolveSafeExtension(file);
        const uniqueName = `media-${Date.now()}-${crypto.randomUUID()}${safeExt}`;
        cb(null, uniqueName);
    },
});

const fileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: multer.FileFilterCallback
) => {
    const mime = file.mimetype.toLowerCase();
    if (isAllowedMime(mime)) {
        cb(null, true);
    } else {
        cb(
            new Error(
                "صيغة الملف غير مدعومة. يُسمح فقط بالصور (JPG, PNG, WEBP, GIF) والفيديوهات (MP4, MOV, WEBM, AVI, MPEG)"
            )
        );
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: MAX_FILE_SIZE_BYTES,
        files: MAX_FILES_PER_BATCH,
    },
});

const cleanupRequestFiles = (req: Request) => {
    const filesToRemove: Express.Multer.File[] = [];

    if (req.file) {
        filesToRemove.push(req.file);
    }
    if (Array.isArray(req.files)) {
        filesToRemove.push(...req.files);
    } else if (req.files && typeof req.files === "object") {
        for (const group of Object.values(req.files)) {
            if (Array.isArray(group)) filesToRemove.push(...group);
        }
    }

    for (const file of filesToRemove) {
        if (file?.path && fs.existsSync(file.path)) {
            try {
                fs.unlinkSync(file.path);
            } catch (err) {
                console.error("فشل حذف الملف المؤقت بعد خطأ الرفع:", err);
            }
        }
    }
};

const handleMulterError = (
    err: unknown,
    req: Request,
    res: Response,
    expectedField: string,
    maxCount: number
) => {
    cleanupRequestFiles(req);

    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                success: false,
                message: "حجم أحد الملفات يتجاوز الحد المسموح به (50 ميجابايت)",
            });
        }
        if (err.code === "LIMIT_FILE_COUNT") {
            return res.status(400).json({
                success: false,
                message: `لا يمكن رفع أكثر من ${maxCount} ملفاً في الدفعة الواحدة`,
            });
        }
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
            const message =
                err.field === expectedField
                    ? maxCount === 1
                        ? "يُسمح برفع ملف واحد فقط في هذا المسار"
                        : `لا يمكن رفع أكثر من ${maxCount} ملفاً في الدفعة الواحدة`
                    : `اسم حقل الملف غير صحيح (${err.field ?? "غير معروف"})، المطلوب: "${expectedField}"`;
            return res.status(400).json({ success: false, message });
        }
        return res.status(400).json({ success: false, message: err.message });
    }

    const message =
        err instanceof Error ? err.message : "حدث خطأ أثناء رفع الملفات";
    return res.status(400).json({ success: false, message });
};

// رفع ملف واحد (المسارات الفردية: POST / و PUT /:id)
export const handleChildMediaUpload = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    upload.single("file")(req, res, (err: unknown) => {
        if (err) return handleMulterError(err, req, res, "file", 1);
        next();
    });
};

// رفع عدة ملفات معاً كألبوم (مسارات الألبومات: POST /albums و POST /albums/:albumId/items)
export const handleChildMediaBatchUpload = (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    upload.array("files", MAX_FILES_PER_BATCH)(req, res, (err: unknown) => {
        if (err) {
            return handleMulterError(err, req, res, "files", MAX_FILES_PER_BATCH);
        }
        next();
    });
};
