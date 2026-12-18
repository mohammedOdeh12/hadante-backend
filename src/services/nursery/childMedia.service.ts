import fs from "fs";
import path from "path";
import { In, IsNull, Not } from "typeorm";
import { AppDataSource } from "../../config/database";
import { ChildMedia, ChildMediaType } from "../../entities/nursery/ChildMedia";
import { ChildMediaAlbum } from "../../entities/nursery/ChildMediaAlbum";
import { Child } from "../../entities/nursery/Child";
import { Classroom } from "../../entities/nursery/Classroom";
import { Nursery } from "../../entities/Nursery";

export interface MediaBatchItemInput {
    mediaUrl: string;
    mediaType?: ChildMediaType;
}

function normalizeDateString(value: string): string {
    const raw = String(value ?? "").trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        throw new Error("صيغة التاريخ غير صالحة (المطلوب YYYY-MM-DD)");
    }
    const parsed = new Date(`${raw}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== raw) {
        throw new Error("التاريخ المدخل غير صحيح");
    }
    return raw;
}

function formatDateOnly(value: string | Date): string {
    return typeof value === "string" ? value.slice(0, 10) : String(value).slice(0, 10);
}

export class ChildMediaService {
    private childMediaRepo = AppDataSource.getRepository(ChildMedia);
    private albumRepo = AppDataSource.getRepository(ChildMediaAlbum);
    private childRepo = AppDataSource.getRepository(Child);
    private classroomRepo = AppDataSource.getRepository(Classroom);
    private nurseryRepo = AppDataSource.getRepository(Nursery);

    private formatMedia(record: ChildMedia) {
        return {
            id: record.id,
            mediaUrl: record.mediaUrl,
            mediaType: record.mediaType,
            title: record.title ?? "",
            caption: record.caption ?? "",
            date: formatDateOnly(record.date),
            albumId: record.album?.id ?? null,
            child: record.child
                ? {
                      id: record.child.id,
                      firstName: record.child.firstName,
                      lastName: record.child.lastName,
                      classroom: record.child.classroom
                          ? {
                                id: record.child.classroom.id,
                                name: record.child.classroom.name,
                            }
                          : null,
                  }
                : null,
            classroom: record.classroom
                ? {
                      id: record.classroom.id,
                      name: record.classroom.name,
                  }
                : null,
            createdAt: record.createdAt,
            updatedAt: record.updatedAt,
        };
    }

    private formatAlbum(album: ChildMediaAlbum) {
        const sortedItems = [...(album.items ?? [])].sort((a, b) => a.id - b.id);
        const formattedItems = sortedItems.map((item) => ({
            id: item.id,
            mediaUrl: item.mediaUrl,
            mediaType: item.mediaType,
            date: formatDateOnly(item.date),
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
        }));

        const imagesCount = formattedItems.filter(
            (i) => i.mediaType === ChildMediaType.IMAGE
        ).length;
        const videosCount = formattedItems.filter(
            (i) => i.mediaType === ChildMediaType.VIDEO
        ).length;

        return {
            id: album.id,
            title: album.title ?? "",
            caption: album.caption ?? "",
            date: formatDateOnly(album.date),
            child: album.child
                ? {
                      id: album.child.id,
                      firstName: album.child.firstName,
                      lastName: album.child.lastName,
                      classroom: album.child.classroom
                          ? {
                                id: album.child.classroom.id,
                                name: album.child.classroom.name,
                            }
                          : null,
                  }
                : null,
            classroom: album.classroom
                ? {
                      id: album.classroom.id,
                      name: album.classroom.name,
                  }
                : null,
            itemsCount: formattedItems.length,
            imagesCount,
            videosCount,
            coverItem: formattedItems[0] ?? null,
            items: formattedItems,
            createdAt: album.createdAt,
            updatedAt: album.updatedAt,
        };
    }

    private async findMediaEntity(id: number, nurseryId: number) {
        if (!Number.isInteger(id) || id <= 0) {
            throw new Error("معرّف الميديا غير صالح");
        }
        const record = await this.childMediaRepo.findOne({
            where: { id, nursery: { id: nurseryId } },
            relations: { child: { classroom: true }, classroom: true, album: true },
        });
        if (!record) {
            throw new Error("سجل الميديا غير موجود أو لا تملك صلاحية الوصول إليه");
        }
        return record;
    }

    private async findAlbumEntity(albumId: number, nurseryId: number) {
        if (!Number.isInteger(albumId) || albumId <= 0) {
            throw new Error("معرّف الألبوم غير صالح");
        }
        const album = await this.albumRepo.findOne({
            where: { id: albumId, nursery: { id: nurseryId } },
            relations: {
                child: { classroom: true },
                classroom: true,
                items: true,
            },
        });
        if (!album) {
            throw new Error("الألبوم غير موجود أو لا تملك صلاحية الوصول إليه");
        }
        return album;
    }

    private deleteLocalFileIfExists(mediaUrl: string) {
        try {
            const marker = "/uploads/child-media/";
            const index = mediaUrl.indexOf(marker);
            if (index === -1) return;

            const rawName = mediaUrl
                .substring(index + marker.length)
                .split("?")[0]
                .split("#")[0];
            const fileName = path.basename(decodeURIComponent(rawName));
            if (!fileName || fileName === "." || fileName === "..") return;

            const uploadsDir = path.resolve(process.cwd(), "uploads", "child-media");
            const filePath = path.resolve(uploadsDir, fileName);
            if (!filePath.startsWith(uploadsDir + path.sep)) return;

            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        } catch (error) {
            console.error("فشل حذف الملف القديم من السيرفر:", error);
        }
    }

    private validateBatchItems(items: MediaBatchItemInput[]) {
        if (!Array.isArray(items) || items.length === 0) {
            throw new Error("يجب إرفاق صورة أو فيديو واحد على الأقل");
        }
        return items.map((item) => {
            const mediaUrl = item.mediaUrl?.trim();
            if (!mediaUrl) {
                throw new Error("يوجد ملف أو رابط فارغ ضمن الألبوم");
            }
            const mediaType = item.mediaType ?? ChildMediaType.IMAGE;
            if (!Object.values(ChildMediaType).includes(mediaType)) {
                throw new Error("نوع الملف غير صالح. القيم المسموحة: image, video");
            }
            return { mediaUrl, mediaType };
        });
    }

    private async resolveChild(nurseryId: number, childId?: number | null) {
        if (childId === undefined || childId === null) return null;
        if (!Number.isInteger(childId) || childId <= 0) {
            throw new Error("معرّف الطفل غير صالح");
        }
        const foundChild = await this.childRepo.findOne({
            where: { id: childId, nursery: { id: nurseryId } },
            relations: { classroom: true },
        });
        if (!foundChild) throw new Error("الطفل غير موجود أو لا يتبع لهذه الحضانة");
        return foundChild;
    }

    private async resolveClassroom(nurseryId: number, classroomId?: number | null) {
        if (classroomId === undefined || classroomId === null) return null;
        if (!Number.isInteger(classroomId) || classroomId <= 0) {
            throw new Error("معرّف الصف غير صالح");
        }
        const foundClassroom = await this.classroomRepo.findOneBy({
            id: classroomId,
            nursery: { id: nurseryId },
        });
        if (!foundClassroom) throw new Error("الصف غير موجود أو لا يتبع لهذه الحضانة");
        return foundClassroom;
    }

    // ============ خدمات الألبومات (الرفع الجماعي كمنشور واحد) ============

    // 1. إنشاء ألبوم جديد مع عدة صور/فيديوهات - POST /albums
    async createAlbum(
        nurseryId: number,
        data: {
            date: string;
            title?: string | null;
            caption?: string | null;
            childId?: number | null;
            classroomId?: number | null;
            items: MediaBatchItemInput[];
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");
        if (!data.date) throw new Error("التاريخ (date) مطلوب");

        const date = normalizeDateString(data.date);
        const validatedItems = this.validateBatchItems(data.items);
        const child = await this.resolveChild(nurseryId, data.childId);
        const classroom = await this.resolveClassroom(nurseryId, data.classroomId);
        const title = data.title?.trim() || null;
        const caption = data.caption?.trim() || null;

        const savedAlbumId = await AppDataSource.transaction(async (manager) => {
            const albumEntity = manager.create(ChildMediaAlbum, {
                date,
                title,
                caption,
                child,
                classroom,
                nursery,
            });
            const savedAlbum = await manager.save(ChildMediaAlbum, albumEntity);

            const mediaEntities = validatedItems.map((item) =>
                manager.create(ChildMedia, {
                    mediaUrl: item.mediaUrl,
                    mediaType: item.mediaType,
                    date,
                    title,
                    caption,
                    child,
                    classroom,
                    nursery,
                    album: savedAlbum,
                })
            );
            await manager.save(ChildMedia, mediaEntities);
            return savedAlbum.id;
        });

        const fullAlbum = await this.findAlbumEntity(savedAlbumId, nurseryId);
        return this.formatAlbum(fullAlbum);
    }

    // 2. جلب جميع الألبومات (مع فلترة اختيارية) - GET /albums
    async getAllAlbums(
        nurseryId: number,
        filters?: {
            childId?: number;
            classroomId?: number;
            date?: string;
            mediaType?: ChildMediaType;
        }
    ) {
        const whereCondition: Record<string, unknown> = { nursery: { id: nurseryId } };

        if (filters?.childId !== undefined) {
            if (!Number.isInteger(filters.childId) || filters.childId <= 0) {
                throw new Error("معرّف الطفل غير صالح");
            }
            whereCondition.child = { id: filters.childId };
        }
        if (filters?.classroomId !== undefined) {
            if (!Number.isInteger(filters.classroomId) || filters.classroomId <= 0) {
                throw new Error("معرّف الصف غير صالح");
            }
            whereCondition.classroom = { id: filters.classroomId };
        }
        if (filters?.date) {
            whereCondition.date = normalizeDateString(filters.date);
        }

        if (filters?.mediaType !== undefined) {
            if (!Object.values(ChildMediaType).includes(filters.mediaType)) {
                throw new Error("نوع الملف غير صالح");
            }
            const matchingItems = await this.childMediaRepo.find({
                where: {
                    nursery: { id: nurseryId },
                    mediaType: filters.mediaType,
                    album: Not(IsNull()),
                },
                select: { id: true, album: { id: true } },
                relations: { album: true },
            });
            const matchingAlbumIds = Array.from(
                new Set(
                    matchingItems
                        .map((item) => item.album?.id)
                        .filter((id): id is number => typeof id === "number")
                )
            );
            if (matchingAlbumIds.length === 0) return [];
            whereCondition.id = In(matchingAlbumIds);
        }

        const albums = await this.albumRepo.find({
            where: whereCondition,
            relations: {
                child: { classroom: true },
                classroom: true,
                items: true,
            },
            order: { date: "DESC", createdAt: "DESC", id: "DESC" },
        });
        return albums.map((album) => this.formatAlbum(album));
    }

    // 3. جلب ألبومات طفل معين - GET /albums/child/:childId
    async getAlbumsByChild(nurseryId: number, childId: number) {
        return this.getAllAlbums(nurseryId, { childId });
    }

    // 4. جلب ألبومات صف معين - GET /albums/classroom/:classroomId
    async getAlbumsByClassroom(nurseryId: number, classroomId: number) {
        return this.getAllAlbums(nurseryId, { classroomId });
    }

    // 5. جلب ألبوم معين - GET /albums/:albumId
    async getAlbumById(albumId: number, nurseryId: number) {
        const album = await this.findAlbumEntity(albumId, nurseryId);
        return this.formatAlbum(album);
    }

    // 6. تعديل بيانات الألبوم ومزامنتها على صوره - PUT /albums/:albumId
    async updateAlbum(
        albumId: number,
        nurseryId: number,
        data: {
            date?: string;
            title?: string | null;
            caption?: string | null;
            childId?: number | null;
            classroomId?: number | null;
        }
    ) {
        const album = await this.findAlbumEntity(albumId, nurseryId);

        if (data.childId !== undefined) {
            album.child = await this.resolveChild(nurseryId, data.childId);
        }
        if (data.classroomId !== undefined) {
            album.classroom = await this.resolveClassroom(nurseryId, data.classroomId);
        }
        if (data.date !== undefined) {
            album.date = normalizeDateString(data.date);
        }
        if (data.title !== undefined) {
            album.title = data.title?.trim() || null;
        }
        if (data.caption !== undefined) {
            album.caption = data.caption?.trim() || null;
        }

        await AppDataSource.transaction(async (manager) => {
            await manager.save(ChildMediaAlbum, album);
            if (album.items?.length) {
                for (const item of album.items) {
                    item.date = album.date;
                    item.title = album.title;
                    item.caption = album.caption;
                    item.child = album.child;
                    item.classroom = album.classroom;
                }
                await manager.save(ChildMedia, album.items);
            }
        });

        const updated = await this.findAlbumEntity(albumId, nurseryId);
        return this.formatAlbum(updated);
    }

    // 7. إضافة صور/فيديوهات جديدة داخل ألبوم موجود - POST /albums/:albumId/items
    async addItemsToAlbum(
        albumId: number,
        nurseryId: number,
        items: MediaBatchItemInput[]
    ) {
        const album = await this.findAlbumEntity(albumId, nurseryId);
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        const validatedItems = this.validateBatchItems(items);
        const newMediaEntities = validatedItems.map((item) =>
            this.childMediaRepo.create({
                mediaUrl: item.mediaUrl,
                mediaType: item.mediaType,
                date: formatDateOnly(album.date),
                title: album.title ?? null,
                caption: album.caption ?? null,
                child: album.child ?? null,
                classroom: album.classroom ?? null,
                nursery,
                album,
            })
        );

        await this.childMediaRepo.save(newMediaEntities);
        const updated = await this.findAlbumEntity(albumId, nurseryId);
        return this.formatAlbum(updated);
    }

    // 8. حذف الألبوم بالكامل مع جميع ملفاته من السيرفر - DELETE /albums/:albumId
    async deleteAlbum(albumId: number, nurseryId: number) {
        const album = await this.findAlbumEntity(albumId, nurseryId);
        const urls = (album.items ?? []).map((item) => item.mediaUrl);

        await this.albumRepo.remove(album);
        for (const url of urls) {
            this.deleteLocalFileIfExists(url);
        }
        return { message: "تم حذف الألبوم وجميع ملفاته بنجاح" };
    }

    // ============ خدمات العنصر الفردي (متوافقة مع المسارات السابقة) ============

    async createChildMedia(
        nurseryId: number,
        data: {
            mediaUrl: string;
            mediaType?: ChildMediaType;
            date: string;
            title?: string | null;
            caption?: string | null;
            childId?: number | null;
            classroomId?: number | null;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        const mediaUrl = data.mediaUrl?.trim();
        if (!mediaUrl || !data.date) {
            throw new Error("الملف المرفوع (file) أو رابط الملف (mediaUrl) والتاريخ (date) حقول مطلوبة");
        }

        const date = normalizeDateString(data.date);
        const mediaType = data.mediaType ?? ChildMediaType.IMAGE;
        if (!Object.values(ChildMediaType).includes(mediaType)) {
            throw new Error("نوع الملف غير صالح. القيم المسموحة: image, video");
        }

        const child = await this.resolveChild(nurseryId, data.childId);
        const classroom = await this.resolveClassroom(nurseryId, data.classroomId);

        const childMedia = this.childMediaRepo.create({
            mediaUrl,
            mediaType,
            title: data.title?.trim() || null,
            caption: data.caption?.trim() || null,
            date,
            child,
            classroom,
            nursery,
        });

        const saved = await this.childMediaRepo.save(childMedia);
        return this.formatMedia(saved);
    }

    async getAllChildMedia(
        nurseryId: number,
        filters?: {
            childId?: number;
            classroomId?: number;
            date?: string;
            mediaType?: ChildMediaType;
        }
    ) {
        const whereCondition: Record<string, unknown> = { nursery: { id: nurseryId } };

        if (filters?.childId !== undefined) {
            if (!Number.isInteger(filters.childId) || filters.childId <= 0) {
                throw new Error("معرّف الطفل غير صالح");
            }
            whereCondition.child = { id: filters.childId };
        }
        if (filters?.classroomId !== undefined) {
            if (!Number.isInteger(filters.classroomId) || filters.classroomId <= 0) {
                throw new Error("معرّف الصف غير صالح");
            }
            whereCondition.classroom = { id: filters.classroomId };
        }
        if (filters?.date) {
            whereCondition.date = normalizeDateString(filters.date);
        }
        if (filters?.mediaType !== undefined) {
            if (!Object.values(ChildMediaType).includes(filters.mediaType)) {
                throw new Error("نوع الملف غير صالح");
            }
            whereCondition.mediaType = filters.mediaType;
        }

        const records = await this.childMediaRepo.find({
            where: whereCondition,
            relations: { child: { classroom: true }, classroom: true, album: true },
            order: { date: "DESC", createdAt: "DESC", id: "DESC" },
        });
        return records.map((r) => this.formatMedia(r));
    }

    async getMediaByChild(nurseryId: number, childId: number) {
        if (!Number.isInteger(childId) || childId <= 0) {
            throw new Error("معرّف الطفل غير صالح");
        }
        const records = await this.childMediaRepo.find({
            where: { child: { id: childId }, nursery: { id: nurseryId } },
            relations: { child: { classroom: true }, classroom: true, album: true },
            order: { date: "DESC", createdAt: "DESC", id: "DESC" },
        });
        return records.map((r) => this.formatMedia(r));
    }

    async getMediaByClassroom(nurseryId: number, classroomId: number) {
        if (!Number.isInteger(classroomId) || classroomId <= 0) {
            throw new Error("معرّف الصف غير صالح");
        }
        const records = await this.childMediaRepo.find({
            where: { classroom: { id: classroomId }, nursery: { id: nurseryId } },
            relations: { child: { classroom: true }, classroom: true, album: true },
            order: { date: "DESC", createdAt: "DESC", id: "DESC" },
        });
        return records.map((r) => this.formatMedia(r));
    }

    async getChildMediaById(id: number, nurseryId: number) {
        const record = await this.findMediaEntity(id, nurseryId);
        return this.formatMedia(record);
    }

    async updateChildMedia(
        id: number,
        nurseryId: number,
        data: {
            mediaUrl?: string;
            mediaType?: ChildMediaType;
            title?: string | null;
            caption?: string | null;
            date?: string;
            childId?: number | null;
            classroomId?: number | null;
        }
    ) {
        const record = await this.findMediaEntity(id, nurseryId);

        if (data.childId !== undefined) {
            record.child = await this.resolveChild(nurseryId, data.childId);
        }
        if (data.classroomId !== undefined) {
            record.classroom = await this.resolveClassroom(nurseryId, data.classroomId);
        }
        if (data.mediaUrl !== undefined) {
            const trimmedUrl = data.mediaUrl.trim();
            if (!trimmedUrl) {
                throw new Error("رابط الملف لا يمكن أن يكون فارغاً");
            }
            if (trimmedUrl !== record.mediaUrl) {
                this.deleteLocalFileIfExists(record.mediaUrl);
                record.mediaUrl = trimmedUrl;
            }
        }
        if (data.mediaType !== undefined) {
            if (!Object.values(ChildMediaType).includes(data.mediaType)) {
                throw new Error("نوع الملف غير صالح");
            }
            record.mediaType = data.mediaType;
        }
        if (data.title !== undefined) record.title = data.title?.trim() || null;
        if (data.caption !== undefined) record.caption = data.caption?.trim() || null;
        if (data.date !== undefined) record.date = normalizeDateString(data.date);

        const saved = await this.childMediaRepo.save(record);
        return this.formatMedia(saved);
    }

    async deleteChildMedia(id: number, nurseryId: number) {
        const record = await this.findMediaEntity(id, nurseryId);
        const mediaUrl = record.mediaUrl;
        await this.childMediaRepo.remove(record);
        this.deleteLocalFileIfExists(mediaUrl);
        return { message: "تم حذف الملف من الألبوم بنجاح" };
    }
}
