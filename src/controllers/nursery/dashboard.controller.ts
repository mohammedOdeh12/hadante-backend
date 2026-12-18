import { Request, Response } from "express";
import { AppDataSource } from "../../config/database";
import { Child } from "../../entities/nursery/Child";
import { AttendanceStatus, ChildAttendance } from "../../entities/nursery/ChildAttendance";
import { ChildDailyReport } from "../../entities/nursery/ChildDailyReport";
import { ChildInvoice, InvoiceStatus } from "../../entities/nursery/ChildInvoice";

type NurseryAuthRequest = Request & {
  user?: { nurseryId?: number };
  nurseryId?: number;
};

function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toMonthKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function calcPercentChange(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

export const getNurseryDashboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const authReq = req as NurseryAuthRequest;
    const nurseryId = authReq.user?.nurseryId ?? authReq.nurseryId;

    if (!nurseryId) {
      res.status(401).json({ success: false, message: "Unauthorized: Nursery ID missing" });
      return;
    }

    const rawMonths = Number(req.query.months);
    const monthsCount = Number.isFinite(rawMonths) && rawMonths > 0 ? Math.min(rawMonths, 24) : 6;

    const now = new Date();
    const todayStr = toDateString(now);

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = toDateString(yesterday);

    const currentMonthKey = toMonthKey(now);
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonthKey = toMonthKey(prevMonthDate);

    const childRepo = AppDataSource.getRepository(Child);
    const attendanceRepo = AppDataSource.getRepository(ChildAttendance);
    const reportRepo = AppDataSource.getRepository(ChildDailyReport);
    const invoiceRepo = AppDataSource.getRepository(ChildInvoice);

    const [
      allChildren,
      todayAttendances,
      todayReportsCount,
      yesterdayReportsCount,
      paidInvoices,
      recentChildren,
      recentReports,
      recentInvoices,
    ] = await Promise.all([
      childRepo.find({
        where: { nursery: { id: nurseryId } },
        select: { id: true, createdAt: true },
      }),
      attendanceRepo.find({
        where: { nursery: { id: nurseryId }, date: todayStr },
        select: { id: true, status: true },
      }),
      reportRepo.count({
        where: { nursery: { id: nurseryId }, date: todayStr },
      }),
      reportRepo.count({
        where: { nursery: { id: nurseryId }, date: yesterdayStr },
      }),
      invoiceRepo.find({
        where: { nursery: { id: nurseryId }, status: InvoiceStatus.PAID },
        select: {
          id: true,
          amount: true,
          paidAt: true,
          createdAt: true,
          dueDate: true,
        },
      }),
      childRepo.find({
        where: { nursery: { id: nurseryId } },
        order: { createdAt: "DESC" },
        take: 5,
      }),
      reportRepo.find({
        where: { nursery: { id: nurseryId } },
        relations: { child: true },
        order: { createdAt: "DESC" },
        take: 5,
      }),
      invoiceRepo.find({
        where: { nursery: { id: nurseryId } },
        relations: { child: true },
        order: { updatedAt: "DESC" },
        take: 5,
      }),
    ]);

    // 1. إحصائيات الأطفال
    const totalChildren = allChildren.length;
    const childrenThisMonth = allChildren.filter(
      (c) => toMonthKey(new Date(c.createdAt)) === currentMonthKey
    ).length;
    const childrenPrevMonth = allChildren.filter(
      (c) => toMonthKey(new Date(c.createdAt)) === prevMonthKey
    ).length;

    // 2. الإيرادات والاشتراكات المدفوعة حسب الأشهر
    const revenueMap = new Map<string, number>();
    const monthKeys: string[] = [];

    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = toMonthKey(d);
      monthKeys.push(key);
      revenueMap.set(key, 0);
    }

    let currentMonthRevenue = 0;
    let prevMonthRevenue = 0;
    let currentMonthPaidCount = 0;
    let prevMonthPaidCount = 0;

    for (const inv of paidInvoices) {
      const effectiveDate = inv.paidAt ? new Date(inv.paidAt) : new Date(inv.createdAt);
      const key = toMonthKey(effectiveDate);
      const amount = Number(inv.amount) || 0;

      if (revenueMap.has(key)) {
        revenueMap.set(key, (revenueMap.get(key) ?? 0) + amount);
      }

      if (key === currentMonthKey) {
        currentMonthRevenue += amount;
        currentMonthPaidCount += 1;
      } else if (key === prevMonthKey) {
        prevMonthRevenue += amount;
        prevMonthPaidCount += 1;
      }
    }

    const activeSubscriptions =
      currentMonthPaidCount > 0 ? currentMonthPaidCount : paidInvoices.length;

    // 3. حضور اليوم
    let present = 0;
    let absent = 0;
    let excused = 0;

    for (const record of todayAttendances) {
      if (record.status === AttendanceStatus.PRESENT || record.status === AttendanceStatus.LATE) {
        present += 1;
      } else if (record.status === AttendanceStatus.ABSENT) {
        absent += 1;
      } else if (record.status === AttendanceStatus.EXCUSED) {
        excused += 1;
      }
    }

    // 4. تجميع آخر النشاطات وترتيبها زمنياً
    const activities: Array<{
      id: string;
      type: "child_registered" | "subscription_renewed" | "daily_report_sent" | "system_alert";
      actorName: string;
      message?: string;
      createdAt: string;
    }> = [];

    for (const child of recentChildren) {
      activities.push({
        id: `child-${child.id}`,
        type: "child_registered",
        actorName: `${child.firstName} ${child.lastName}`.trim(),
        createdAt: new Date(child.createdAt).toISOString(),
      });
    }

    for (const report of recentReports) {
      const childName = report.child
        ? `${report.child.firstName} ${report.child.lastName}`.trim()
        : `#${report.id}`;
      activities.push({
        id: `report-${report.id}`,
        type: "daily_report_sent",
        actorName: childName,
        createdAt: new Date(report.createdAt).toISOString(),
      });
    }

    for (const inv of recentInvoices) {
      const childName = inv.child
        ? `${inv.child.firstName} ${inv.child.lastName}`.trim()
        : inv.invoiceNumber;

      if (inv.status === InvoiceStatus.PAID) {
        activities.push({
          id: `invoice-paid-${inv.id}`,
          type: "subscription_renewed",
          actorName: childName,
          message: inv.title,
          createdAt: new Date(inv.paidAt ?? inv.updatedAt).toISOString(),
        });
      } else if (inv.status === InvoiceStatus.OVERDUE) {
        activities.push({
          id: `invoice-overdue-${inv.id}`,
          type: "system_alert",
          actorName: childName,
          message: inv.title,
          createdAt: new Date(inv.updatedAt).toISOString(),
        });
      }
    }

    activities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.status(200).json({
      success: true,
      stats: {
        totalChildren,
        totalChildrenChange: calcPercentChange(childrenThisMonth, childrenPrevMonth),
        activeSubscriptions,
        activeSubscriptionsChange: calcPercentChange(currentMonthPaidCount, prevMonthPaidCount),
        reportsSentToday: todayReportsCount,
        reportsChange: calcPercentChange(todayReportsCount, yesterdayReportsCount),
        monthlyRevenue: Math.round(currentMonthRevenue * 100) / 100,
        monthlyRevenueChange: calcPercentChange(currentMonthRevenue, prevMonthRevenue),
        updatedAt: now.toISOString(),
      },
      attendance: {
        present,
        absent,
        excused,
      },
      revenue: monthKeys.map((month) => ({
        month,
        amount: Math.round((revenueMap.get(month) ?? 0) * 100) / 100,
      })),
      activities: activities.slice(0, 10),
    });
  } catch (error) {
    console.error("Nursery Dashboard Error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to load nursery dashboard data",
    });
  }
};