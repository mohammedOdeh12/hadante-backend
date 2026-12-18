import { AppDataSource } from "../../config/database";
import { Parent } from "../../entities/nursery/Parent";
import { Nursery } from "../../entities/Nursery";
import * as bcrypt from "bcrypt";

export class ParentService {
  private parentRepo = AppDataSource.getRepository(Parent);
  private nurseryRepo = AppDataSource.getRepository(Nursery);

  // 1. إضافة ولي أمر جديد
    async createParent(nurseryId: number, data: { firstName: string, lastName: string, phone: string, email?: string, password: string }) {
        const nursery = await this.nurseryRepo.findOneBy({ id: nurseryId });
        if (!nursery) throw new Error("الحضانة غير موجودة");

        // 🌟 التعديل: التحقق من الهاتف وكلمة المرور فقط
        if (!data.phone || !data.password) {
            throw new Error("رقم الهاتف وكلمة المرور مطلوبان لإنشاء حساب ولي الأمر");
        }

        const existingPhone = await this.parentRepo.findOneBy({ phone: data.phone });
        if (existingPhone) throw new Error("رقم الهاتف مسجل لولي أمر آخر مسبقاً");

        if (data.email) {
            const existingEmail = await this.parentRepo.findOneBy({ email: data.email });
            if (existingEmail) throw new Error("البريد الإلكتروني مسجل لولي أمر آخر مسبقاً");
        }

        const hashedPassword = await bcrypt.hash(data.password, 10);

        const parent = this.parentRepo.create({
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone,
            email: data.email, // اختياري
            password: hashedPassword,
            nursery
        });

        const savedParent = await this.parentRepo.save(parent);
        const { password, ...parentWithoutPassword } = savedParent;
        return parentWithoutPassword;
    }

  // 2. جلب جميع أولياء الأمور التابعين للحضانة
    async getParentsByNursery(nurseryId: number) {
        return await this.parentRepo.find({
            where: { nursery: { id: nurseryId } },
            relations: { children: true },
            // 🌟 التعديل هنا: تحويل المصفوفة إلى Object
            select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
                isActive: true,
                createdAt: true
            }
        });
    }

  // 3. جلب ولي أمر معين
    async getParentById(parentId: number, nurseryId: number) {
        const parent = await this.parentRepo.findOne({
            where: { id: parentId, nursery: { id: nurseryId } },
            relations: { children: true },
            // 🌟 التعديل هنا أيضاً
            select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
                isActive: true,
                createdAt: true
            }
        });
        if (!parent) throw new Error("ولي الأمر غير موجود أو لا تملك صلاحية الوصول إليه");
        return parent;
    }

  // 4. تعديل بيانات ولي الأمر (وإعادة تعيين كلمة المرور)
    async updateParent(parentId: number, nurseryId: number, data: { firstName?: string, lastName?: string, phone?: string, email?: string, isActive?: boolean, password?: string }) {
        const parent = await this.parentRepo.findOne({
            where: { id: parentId, nursery: { id: nurseryId } }
        });
        if (!parent) throw new Error("ولي الأمر غير موجود أو لا تملك صلاحية الوصول إليه");

        if (data.phone && data.phone !== parent.phone) {
            const existingPhone = await this.parentRepo.findOneBy({ phone: data.phone });
            if (existingPhone) throw new Error("رقم الهاتف الجديد مستخدم بالفعل");
            parent.phone = data.phone;
        }

        if (data.email && data.email !== parent.email) {
            const existingEmail = await this.parentRepo.findOneBy({ email: data.email });
            if (existingEmail) throw new Error("البريد الإلكتروني الجديد مستخدم بالفعل");
            parent.email = data.email;
        }

        if (data.firstName) parent.firstName = data.firstName;
        if (data.lastName) parent.lastName = data.lastName;
        if (data.isActive !== undefined) parent.isActive = data.isActive;

        // 🌟 التعديل هنا: السماح للموظف بتعيين كلمة مرور جديدة إذا أراد
        if (data.password) {
            parent.password = await bcrypt.hash(data.password, 10);
        }

        const updatedParent = await this.parentRepo.save(parent);
        
        // نخفي الباسورد من النتيجة الراجعة
        const { password, ...parentWithoutPassword } = updatedParent;
        return parentWithoutPassword;
    }
  // 5. حذف ولي الأمر
  async deleteParent(parentId: number, nurseryId: number) {
    const parent = await this.parentRepo.findOne({
      where: { id: parentId, nursery: { id: nurseryId } },
    });
    if (!parent)
      throw new Error("ولي الأمر غير موجود أو لا تملك صلاحية الوصول إليه");

    await this.parentRepo.remove(parent);
    return { message: "تم حذف ولي الأمر بنجاح" };
  }
}
