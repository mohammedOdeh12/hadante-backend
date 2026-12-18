import { AppDataSource } from "../../config/database";
import {
    Notification,
    NotificationType,
    NotificationRecipientType
} from "../../entities/nursery/Notification";
import { Parent } from "../../entities/nursery/Parent";
import { Child } from "../../entities/nursery/Child";
import { Nursery } from "../../entities/Nursery";

export class NotificationService {
    private notificationRepo = AppDataSource.getRepository(Notification);
    private parentRepo = AppDataSource.getRepository(Parent);
    private childRepo = AppDataSource.getRepository(Child);
    private nurseryRepo = AppDataSource.getRepository(Nursery);

    // تنسيق الاستجابة ومنع تسريب password أو كائن nursery الكامل
    private formatNotification(notification: Notification) {
        return {
            id: notification.id,
            title: notification.title,
            body: notification.body,
            type: notification.type,
            recipientType: notification.recipientType,
            isRead: notification.isRead,
            readAt: notification.readAt ?? null,
            metadata: notification.metadata ?? null,
            parent: notification.parent
                ? {
                      id: notification.parent.id,
                      firstName: notification.parent.firstName,
                      lastName: notification.parent.lastName,
                      phone: notification.parent.phone,
                      email: notification.parent.email ?? null
                  }
                : null,
            child: notification.child
                ? {
                      id: notification.child.id,
                      firstName: notification.child.firstName,
                      lastName: notification.child.lastName
                  }
                : null,
            createdAt: notification.createdAt,
            updatedAt: notification.updatedAt
        };
    }

    // جلب الكائن الخام للاستخدام الداخلي (التعديل / القراءة / الحذف)
    private async findNotificationEntity(id: number, nurseryId: number) {
        if (!Number.isInteger(id) || id <= 0) {
            throw new Error("معرّف الإشعار غير صالح");
        }
        const notification = await this.notificationRepo.findOne({
            where: { id, nursery: { id: nurseryId } },
            relations: { parent: true, child: true }
        });
        if (!notification) {
            throw new Error("الإشعار غير موجود أو لا تملك صلاحية الوصول إليه");
        }
        return notification;
    }

    // 1. إنشاء وإرسال إشعار جديد - POST
    async createNotification(
        nurseryId: number,
        data: {
            title: string;
            body: string;
            type?: NotificationType;
            recipientType: NotificationRecipientType;
            parentId?: number | null;
            childId?: number | null;
            metadata?: Record<string, any> | null;
        }
    ) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        const title = data.title?.trim();
        const body = data.body?.trim();

        if (!title || !body || !data.recipientType) {
            throw new Error("عنوان الإشعار (title)، نص الإشعار (body)، ونوع المستلم (recipientType) حقول مطلوبة");
        }

        if (!Object.values(NotificationRecipientType).includes(data.recipientType)) {
            throw new Error("نوع المستلم غير صالح. القيم المسموحة: parent, child, all_parents");
        }

        const type = data.type ?? NotificationType.GENERAL;
        if (!Object.values(NotificationType).includes(type)) {
            throw new Error("نوع الإشعار غير صالح");
        }

        let parent: Parent | null = null;
        let child: Child | null = null;

        if (data.recipientType === NotificationRecipientType.PARENT) {
            const parentId = Number(data.parentId);
            if (!Number.isInteger(parentId) || parentId <= 0) {
                throw new Error("رقم ولي الأمر (parentId) مطلوب عند اختيار نوع المستلم parent");
            }
            const foundParent = await this.parentRepo.findOneBy({
                id: parentId,
                nursery: { id: nurseryId }
            });
            if (!foundParent) throw new Error("ولي الأمر غير موجود أو لا يتبع لهذه الحضانة");
            parent = foundParent;
        }

        if (data.recipientType === NotificationRecipientType.CHILD) {
            const childId = Number(data.childId);
            if (!Number.isInteger(childId) || childId <= 0) {
                throw new Error("رقم الطفل (childId) مطلوب عند اختيار نوع المستلم child");
            }
            const foundChild = await this.childRepo.findOne({
                where: { id: childId, nursery: { id: nurseryId } },
                relations: { parent: true }
            });
            if (!foundChild) throw new Error("الطفل غير موجود أو لا يتبع لهذه الحضانة");
            child = foundChild;
            // ربط الإشعار تلقائياً بولي أمر الطفل حتى يظهر له في استعلاماته
            parent = foundChild.parent ?? null;
        }

        const notification = this.notificationRepo.create({
            title,
            body,
            type,
            recipientType: data.recipientType,
            isRead: false,
            readAt: null,
            metadata: data.metadata ?? null,
            parent,
            child,
            nursery
        });

        const saved = await this.notificationRepo.save(notification);
        return this.formatNotification(saved);
    }

    // 2. جلب جميع الإشعارات في الحضانة (مع فلترة اختيارية) - GET All
    async getAllNotifications(
        nurseryId: number,
        filters?: {
            recipientType?: NotificationRecipientType;
            type?: NotificationType;
            isRead?: boolean;
            parentId?: number;
            childId?: number;
        }
    ) {
        const whereCondition: any = { nursery: { id: nurseryId } };

        if (filters?.recipientType) {
            whereCondition.recipientType = filters.recipientType;
        }
        if (filters?.type) {
            whereCondition.type = filters.type;
        }
        if (filters?.isRead !== undefined) {
            whereCondition.isRead = filters.isRead;
        }
        if (filters?.parentId) {
            whereCondition.parent = { id: filters.parentId };
        }
        if (filters?.childId) {
            whereCondition.child = { id: filters.childId };
        }

        const notifications = await this.notificationRepo.find({
            where: whereCondition,
            relations: { parent: true, child: true },
            order: { createdAt: "DESC" }
        });

        return notifications.map((n) => this.formatNotification(n));
    }

    // 3. جلب إشعارات ولي أمر معين (الخاصة به + أطفاله + جميع الأهالي) - GET By Parent
    async getNotificationsByParent(nurseryId: number, parentId: number) {
        if (!Number.isInteger(parentId) || parentId <= 0) {
            throw new Error("معرّف ولي الأمر غير صالح");
        }

        const notifications = await this.notificationRepo.find({
            where: [
                { nursery: { id: nurseryId }, parent: { id: parentId } },
                { nursery: { id: nurseryId }, child: { parent: { id: parentId } } },
                { nursery: { id: nurseryId }, recipientType: NotificationRecipientType.ALL_PARENTS }
            ],
            relations: { parent: true, child: true },
            order: { createdAt: "DESC" }
        });

        return notifications.map((n) => this.formatNotification(n));
    }

    // 4. جلب إشعارات طفل معين (الخاصة بالطفل + جميع الأهالي) - GET By Child
    async getNotificationsByChild(nurseryId: number, childId: number) {
        if (!Number.isInteger(childId) || childId <= 0) {
            throw new Error("معرّف الطفل غير صالح");
        }

        const notifications = await this.notificationRepo.find({
            where: [
                { nursery: { id: nurseryId }, child: { id: childId } },
                { nursery: { id: nurseryId }, recipientType: NotificationRecipientType.ALL_PARENTS }
            ],
            relations: { parent: true, child: true },
            order: { createdAt: "DESC" }
        });

        return notifications.map((n) => this.formatNotification(n));
    }

    // 5. جلب إشعار معين بالـ ID - GET By ID
    async getNotificationById(id: number, nurseryId: number) {
        const notification = await this.findNotificationEntity(id, nurseryId);
        return this.formatNotification(notification);
    }

    // 6. تحديد إشعار كمقروء - PATCH Read
    async markAsRead(id: number, nurseryId: number) {
        const notification = await this.findNotificationEntity(id, nurseryId);
        if (!notification.isRead) {
            notification.isRead = true;
            notification.readAt = new Date();
            const saved = await this.notificationRepo.save(notification);
            return this.formatNotification(saved);
        }
        return this.formatNotification(notification);
    }

    // 7. تحديد جميع إشعارات ولي أمر معين كمقروءة - PATCH Read All Parent
    async markAllParentNotificationsAsRead(nurseryId: number, parentId: number) {
        if (!Number.isInteger(parentId) || parentId <= 0) {
            throw new Error("معرّف ولي الأمر غير صالح");
        }

        await this.notificationRepo.update(
            {
                nursery: { id: nurseryId },
                parent: { id: parentId },
                isRead: false
            },
            {
                isRead: true,
                readAt: new Date()
            }
        );
        return { message: "تم تحديد جميع إشعارات ولي الأمر كمقروءة" };
    }

    // 8. تعديل إشعار - PUT
    async updateNotification(
        id: number,
        nurseryId: number,
        data: {
            title?: string;
            body?: string;
            type?: NotificationType;
            isRead?: boolean;
            metadata?: Record<string, any> | null;
        }
    ) {
        const notification = await this.findNotificationEntity(id, nurseryId);

        if (data.title !== undefined) {
            const trimmedTitle = data.title.trim();
            if (!trimmedTitle) throw new Error("عنوان الإشعار لا يمكن أن يكون فارغاً");
            notification.title = trimmedTitle;
        }
        if (data.body !== undefined) {
            const trimmedBody = data.body.trim();
            if (!trimmedBody) throw new Error("نص الإشعار لا يمكن أن يكون فارغاً");
            notification.body = trimmedBody;
        }
        if (data.type !== undefined) {
            if (!Object.values(NotificationType).includes(data.type)) {
                throw new Error("نوع الإشعار غير صالح");
            }
            notification.type = data.type;
        }
        if (data.metadata !== undefined) {
            notification.metadata = data.metadata;
        }

        if (data.isRead !== undefined && data.isRead !== notification.isRead) {
            notification.isRead = data.isRead;
            notification.readAt = data.isRead ? new Date() : null;
        }

        const saved = await this.notificationRepo.save(notification);
        return this.formatNotification(saved);
    }

    // 9. حذف إشعار - DELETE
    async deleteNotification(id: number, nurseryId: number) {
        const notification = await this.findNotificationEntity(id, nurseryId);
        await this.notificationRepo.remove(notification);
        return { message: "تم حذف الإشعار بنجاح" };
    }
}
