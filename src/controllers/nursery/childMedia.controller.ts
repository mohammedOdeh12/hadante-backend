import fs from "fs";
import { Response } from "express";
import {
    ChildMediaService,
    MediaBatchItemInput,
} from "../../services/nursery/childMedia.service";
import { ChildMediaType } from "../../entities/nursery/ChildMedia";
import { NurseryAuthRequest } from "../../middlewares/nursery/authNursery.middleware";

const childMediaService = new ChildMediaService();

const parseOptionalId = (value: unknown): number | null | undefined => {
    if (value === undefined) return undefined;
    if (value === null || value === "" || value === "null") return null;
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error("معرّف غير صالح");
    }
    return parsed;
};

const removeUploadedFiles = (files: Express.Multer.File[]) => {
    for (const file of files) {
        if (file?.path && fs.existsSync(file.path)) {
            try {
                fs.unlinkSync(file.path);
            } catch (err) {
                console.error("فشل حذف الملف المؤقت من السيرفر:", err);
            }
        }
    }
};

const buildUploadedMediaUrl = (req: NurseryAuthRequest, filename: string): string => {
    const forwardedProto = req.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const protocol = forwardedProto || req.protocol;
    const forwardedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || req.get("host");
    return `${protocol}://${host}/uploads/child-media/${filename}`;
};

const parseExternalBatchItems = (raw: unknown): MediaBatchItemInput[] => {
    if (!raw) return [];
    let parsed: unknown = raw;
    if (typeof raw === "string") {
        try {
            parsed = JSON.parse(raw);
        } catch {
            throw new Error("صيغة قائمة الروابط (items) غير صالحة");
        }
    }
    if (!Array.isArray(parsed)) {
        throw new Error("قائمة الروابط (items) يجب أن تكون مصفوفة");
    }
    return parsed
        .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object"))
        .map((entry) => ({
            mediaUrl: typeof entry.mediaUrl === "string" ? entry.mediaUrl.trim() : "",
            mediaType:
                entry.mediaType === ChildMediaType.VIDEO
                    ? ChildMediaType.VIDEO
                    : ChildMediaType.IMAGE,
        }));
};

const collectBatchItems = (
    req: NurseryAuthRequest,
    uploadedFiles: Express.Multer.File[]
): MediaBatchItemInput[] => {
    const fromFiles: MediaBatchItemInput[] = uploadedFiles.map((file) => ({
        mediaUrl: buildUploadedMediaUrl(req, file.filename),
        mediaType: file.mimetype.startsWith("video/")
            ? ChildMediaType.VIDEO
            : ChildMediaType.IMAGE,
    }));

    const fromBody = [
        ...parseExternalBatchItems(req.body.externalItems),
        ...parseExternalBatchItems(req.body.items),
    ];

    if (
        fromFiles.length === 0 &&
        fromBody.length === 0 &&
        typeof req.body.mediaUrl === "string" &&
        req.body.mediaUrl.trim()
    ) {
        fromBody.push({
            mediaUrl: req.body.mediaUrl.trim(),
            mediaType:
                req.body.mediaType === ChildMediaType.VIDEO
                    ? ChildMediaType.VIDEO
                    : ChildMediaType.IMAGE,
        });
    }

    return [...fromFiles, ...fromBody];
};

// ============ وحدات التحكم بالألبومات ============

export const createAlbum = async (req: NurseryAuthRequest, res: Response) => {
    const uploadedFiles = Array.isArray(req.files) ? req.files : [];
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const items = collectBatchItems(req, uploadedFiles);
        const album = await childMediaService.createAlbum(nurseryId, {
            date: req.body.date,
            title: req.body.title,
            caption: req.body.caption,
            childId: parseOptionalId(req.body.childId),
            classroomId: parseOptionalId(req.body.classroomId),
            items,
        });

        res.status(201).json({ success: true, data: album });
    } catch (error: any) {
        removeUploadedFiles(uploadedFiles);
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAllAlbums = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const { childId, classroomId, date, mediaType } = req.query;
        const albums = await childMediaService.getAllAlbums(nurseryId, {
            childId: childId ? Number(childId) : undefined,
            classroomId: classroomId ? Number(classroomId) : undefined,
            date: date ? String(date) : undefined,
            mediaType: mediaType ? (String(mediaType) as ChildMediaType) : undefined,
        });

        res.status(200).json({ success: true, data: albums });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAlbumsByChild = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const albums = await childMediaService.getAlbumsByChild(
            nurseryId,
            Number(req.params.childId)
        );
        res.status(200).json({ success: true, data: albums });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAlbumsByClassroom = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const albums = await childMediaService.getAlbumsByClassroom(
            nurseryId,
            Number(req.params.classroomId)
        );
        res.status(200).json({ success: true, data: albums });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAlbumById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const album = await childMediaService.getAlbumById(
            Number(req.params.albumId),
            nurseryId
        );
        res.status(200).json({ success: true, data: album });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateAlbum = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const updated = await childMediaService.updateAlbum(
            Number(req.params.albumId),
            nurseryId,
            {
                date: req.body.date,
                title: req.body.title,
                caption: req.body.caption,
                childId: parseOptionalId(req.body.childId),
                classroomId: parseOptionalId(req.body.classroomId),
            }
        );
        res.status(200).json({ success: true, data: updated });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const addItemsToAlbum = async (req: NurseryAuthRequest, res: Response) => {
    const uploadedFiles = Array.isArray(req.files) ? req.files : [];
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const items = collectBatchItems(req, uploadedFiles);
        const updated = await childMediaService.addItemsToAlbum(
            Number(req.params.albumId),
            nurseryId,
            items
        );
        res.status(201).json({ success: true, data: updated });
    } catch (error: any) {
        removeUploadedFiles(uploadedFiles);
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteAlbum = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const result = await childMediaService.deleteAlbum(
            Number(req.params.albumId),
            nurseryId
        );
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

// ============ وحدات التحكم بالعنصر الفردي ============

export const createChildMedia = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        let mediaUrl: string | undefined =
            typeof req.body.mediaUrl === "string" && req.body.mediaUrl.trim()
                ? req.body.mediaUrl.trim()
                : undefined;
        let mediaType: ChildMediaType | undefined =
            typeof req.body.mediaType === "string" && req.body.mediaType.trim()
                ? (req.body.mediaType.trim() as ChildMediaType)
                : undefined;

        if (req.file) {
            mediaUrl = buildUploadedMediaUrl(req, req.file.filename);
            mediaType = req.file.mimetype.startsWith("video/")
                ? ChildMediaType.VIDEO
                : ChildMediaType.IMAGE;
        }

        const record = await childMediaService.createChildMedia(nurseryId, {
            mediaUrl: mediaUrl ?? "",
            mediaType,
            date: req.body.date,
            title: req.body.title,
            caption: req.body.caption,
            childId: parseOptionalId(req.body.childId),
            classroomId: parseOptionalId(req.body.classroomId),
        });

        res.status(201).json({ success: true, data: record });
    } catch (error: any) {
        if (req.file) removeUploadedFiles([req.file]);
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getAllChildMedia = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        const { childId, classroomId, date, mediaType } = req.query;
        const records = await childMediaService.getAllChildMedia(nurseryId, {
            childId: childId ? Number(childId) : undefined,
            classroomId: classroomId ? Number(classroomId) : undefined,
            date: date ? String(date) : undefined,
            mediaType: mediaType ? (String(mediaType) as ChildMediaType) : undefined,
        });

        res.status(200).json({ success: true, data: records });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getMediaByChild = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const records = await childMediaService.getMediaByChild(
            nurseryId,
            Number(req.params.childId)
        );
        res.status(200).json({ success: true, data: records });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getMediaByClassroom = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const records = await childMediaService.getMediaByClassroom(
            nurseryId,
            Number(req.params.classroomId)
        );
        res.status(200).json({ success: true, data: records });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};

export const getChildMediaById = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const record = await childMediaService.getChildMediaById(
            Number(req.params.id),
            nurseryId
        );
        res.status(200).json({ success: true, data: record });
    } catch (error: any) {
        res.status(404).json({ success: false, message: error.message });
    }
};

export const updateChildMedia = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");

        let mediaUrl: string | undefined =
            typeof req.body.mediaUrl === "string" && req.body.mediaUrl.trim()
                ? req.body.mediaUrl.trim()
                : undefined;
        let mediaType: ChildMediaType | undefined =
            typeof req.body.mediaType === "string" && req.body.mediaType.trim()
                ? (req.body.mediaType.trim() as ChildMediaType)
                : undefined;

        if (req.file) {
            mediaUrl = buildUploadedMediaUrl(req, req.file.filename);
            mediaType = req.file.mimetype.startsWith("video/")
                ? ChildMediaType.VIDEO
                : ChildMediaType.IMAGE;
        }

        const updatedRecord = await childMediaService.updateChildMedia(
            Number(req.params.id),
            nurseryId,
            {
                mediaUrl,
                mediaType,
                title: req.body.title,
                caption: req.body.caption,
                date: req.body.date,
                childId: parseOptionalId(req.body.childId),
                classroomId: parseOptionalId(req.body.classroomId),
            }
        );

        res.status(200).json({ success: true, data: updatedRecord });
    } catch (error: any) {
        if (req.file) removeUploadedFiles([req.file]);
        res.status(400).json({ success: false, message: error.message });
    }
};

export const deleteChildMedia = async (req: NurseryAuthRequest, res: Response) => {
    try {
        const nurseryId = req.user?.nurseryId;
        if (!nurseryId) throw new Error("غير مصرح");
        const result = await childMediaService.deleteChildMedia(
            Number(req.params.id),
            nurseryId
        );
        res.status(200).json({ success: true, data: result });
    } catch (error: any) {
        res.status(400).json({ success: false, message: error.message });
    }
};
