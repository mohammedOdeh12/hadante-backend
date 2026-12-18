import { AppDataSource } from "../../config/database";
import { Announcement, AnnouncementType } from "../../entities/nursery/Announcement";
import { Classroom } from "../../entities/nursery/Classroom";
import { Nursery } from "../../entities/Nursery";

export class AnnouncementService {
    private announcementRepo = AppDataSource.getRepository(Announcement);
    private classroomRepo = AppDataSource.getRepository(Classroom);
    private nurseryRepo = AppDataSource.getRepository(Nursery);

    private formatAnnouncement(announcement: Announcement) {
        return {
            id: announcement.id,
            title: announcement.title,
            content: announcement.content,
            type: announcement.type,
            isPinned: Boolean(announcement.isPinned),
            classroom: announcement.classroom
                ? {
                      id: announcement.classroom.id,
                      name: announcement.classroom.name,
                  }
                : null,
            createdAt: announcement.createdAt,
            updatedAt: announcement.updatedAt,
        };
    }

    private async findAnnouncementEntity(announcementId: number, nurseryId: number) {
        if (!Number.isInteger(announcementId) || announcementId <= 0) {
            throw new Error("معرّف الإعلان غير صالح");
        }
        const announcement = await this.announcementRepo.findOne({
            where: { id: announcementId, nursery: { id: nurseryId } },
            relations: { classroom: true },
        });
        if (!announcement) {
            throw new Error("الإعلان غير موجود أو لا تملك صلاحية الوصول إليه");
        }
        return announcement;
    }

    private async resolveClassroom(nurseryId: number, rawClassroomId: unknown): Promise<Classroom | null> {
        if (rawClassroomId === undefined || rawClassroomId === null || String(rawClassroomId).trim() === "") {
            return null;
        }
        const classroomId = Number(rawClassroomId);
        if (!Number.isInteger(classroomId) || classroomId <= 0) {
            throw new Error("معرّف الصف غير صالح");
        }
        const foundClassroom = await this.classroomRepo.findOneBy({
            id: classroomId,
            nursery: { id: nurseryId },
        });
        if (!foundClassroom) {
            throw new Error("الصف غير موجود أو لا يتبع لهذه الحضانة");
        }
        return foundClassroom;
    }

    // 1. إنشاء إعلان جديد - POST
    async createAnnouncement(
        nurseryId: number,
        data: {
            title: string;
            content: string;
            type?: AnnouncementType;
            isPinned?: boolean;
            classroomId?: number | null;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        const title = data.title?.trim();
        const content = data.content?.trim();

        if (!title || !content) {
            throw new Error("عنوان الإعلان (title) ونص الإعلان (content) مطلوبان");
        }

        const type = data.type ?? AnnouncementType.GENERAL;
        if (!Object.values(AnnouncementType).includes(type)) {
            throw new Error("نوع الإعلان غير صالح. القيم المسموحة: general, event, holiday, urgent");
        }

        const classroom = await this.resolveClassroom(nurseryId, data.classroomId);

        const announcement = this.announcementRepo.create({
            title,
            content,
            type,
            isPinned: Boolean(data.isPinned),
            classroom,
            nursery,
        });

        const saved = await this.announcementRepo.save(announcement);
        return this.formatAnnouncement(saved);
    }

    // 2. جلب جميع الإعلانات في الحضانة (مع الفلترة الاختيارية) - GET All
    async getAllAnnouncements(
        nurseryId: number,
        filters?: { classroomId?: number; type?: AnnouncementType }
    ) {
        const whereCondition: Record<string, unknown> = { nursery: { id: nurseryId } };

        if (filters?.classroomId !== undefined) {
            if (!Number.isInteger(filters.classroomId) || filters.classroomId <= 0) {
                throw new Error("معرّف الصف غير صالح");
            }
            whereCondition.classroom = { id: filters.classroomId };
        }
        if (filters?.type !== undefined) {
            if (!Object.values(AnnouncementType).includes(filters.type)) {
                throw new Error("نوع الإعلان غير صالح");
            }
            whereCondition.type = filters.type;
        }

        const announcements = await this.announcementRepo.find({
            where: whereCondition,
            relations: { classroom: true },
            order: { isPinned: "DESC", createdAt: "DESC", id: "DESC" },
        });

        return announcements.map((a) => this.formatAnnouncement(a));
    }

    // 3. جلب الإعلانات الخاصة بصف معين - GET By Classroom
    async getAnnouncementsByClassroom(nurseryId: number, classroomId: number) {
        if (!Number.isInteger(classroomId) || classroomId <= 0) {
            throw new Error("معرّف الصف غير صالح");
        }
        const announcements = await this.announcementRepo.find({
            where: { classroom: { id: classroomId }, nursery: { id: nurseryId } },
            relations: { classroom: true },
            order: { isPinned: "DESC", createdAt: "DESC", id: "DESC" },
        });
        return announcements.map((a) => this.formatAnnouncement(a));
    }

    // 4. جلب إعلان معين بالـ ID - GET By ID
    async getAnnouncementById(announcementId: number, nurseryId: number) {
        const announcement = await this.findAnnouncementEntity(announcementId, nurseryId);
        return this.formatAnnouncement(announcement);
    }

    // 5. تعديل إعلان - PUT
    async updateAnnouncement(
        announcementId: number,
        nurseryId: number,
        data: {
            title?: string;
            content?: string;
            type?: AnnouncementType;
            isPinned?: boolean;
            classroomId?: number | null;
        }
    ) {
        const announcement = await this.findAnnouncementEntity(announcementId, nurseryId);

        if (data.classroomId !== undefined) {
            announcement.classroom = await this.resolveClassroom(nurseryId, data.classroomId);
        }

        if (data.title !== undefined) {
            const trimmedTitle = data.title.trim();
            if (!trimmedTitle) throw new Error("عنوان الإعلان لا يمكن أن يكون فارغاً");
            announcement.title = trimmedTitle;
        }
        if (data.content !== undefined) {
            const trimmedContent = data.content.trim();
            if (!trimmedContent) throw new Error("نص الإعلان لا يمكن أن يكون فارغاً");
            announcement.content = trimmedContent;
        }
        if (data.type !== undefined) {
            if (!Object.values(AnnouncementType).includes(data.type)) {
                throw new Error("نوع الإعلان غير صالح");
            }
            announcement.type = data.type;
        }
        if (data.isPinned !== undefined) {
            announcement.isPinned = Boolean(data.isPinned);
        }

        const saved = await this.announcementRepo.save(announcement);
        return this.formatAnnouncement(saved);
    }

    // 6. حذف إعلان - DELETE
    async deleteAnnouncement(announcementId: number, nurseryId: number) {
        const announcement = await this.findAnnouncementEntity(announcementId, nurseryId);
        await this.announcementRepo.remove(announcement);
        return { message: "تم حذف الإعلان بنجاح" };
    }
}
