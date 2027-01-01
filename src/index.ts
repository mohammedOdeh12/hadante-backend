import "reflect-metadata";
import express, { Application, Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { AppDataSource } from "./config/database";
import { seedInitialData } from "./utils/seed";

// Admin Routes
import authRoutes from "./routes/admin/auth.routes";
import roleRoutes from "./routes/admin/role.routes";
import superAdminRoutes from "./routes/admin/superAdmin.routes";
import nurseryRoutes from "./routes/admin/nursery.routes";
import subscriptionPlanRoutes from "./routes/admin/subscriptionPlan.routes";
import nurserySubscriptionRoutes from "./routes/admin/nurserySubscription.routes";
import nurseryWeeklyActivityRoutes from "./routes/admin/nurseryWeeklyActivity.routes";
import permissionRoutes from "./routes/admin/permission.routes";
import mediaRoutes from "./routes/admin/media.routes";
import userRoutes from "./routes/admin/user.routes";
import userAuthRoutes from "./routes/admin/userAuth.routes";

// Nursery Routes
import classroomRoutes from "./routes/nursery/classroom.routes";
import childRoutes from "./routes/nursery/child.routes";
import parentRoutes from "./routes/nursery/parent.routes";
import classTeacherRoutes from "./routes/nursery/classTeacher.routes";
import classProgramRoutes from "./routes/nursery/classProgram.routes";
import classProgramActivityRoutes from "./routes/nursery/classProgramActivity.routes";
import childAttendanceRoutes from "./routes/nursery/childAttendance.routes";
import childDailyReportRoutes from "./routes/nursery/childDailyReport.routes";
import announcementRoutes from "./routes/nursery/announcement.routes";
import childInvoiceRoutes from "./routes/nursery/childInvoice.routes";
import childMediaRoutes from "./routes/nursery/childMedia.routes";
import childWeeklyObservationRoutes from "./routes/nursery/childWeeklyObservation.routes";
import dashboardRoutes from "./routes/nursery/dashboard.routes";
import notificationRoutes from "./routes/nursery/notification.routes";


// App (Parent) Routes
import familyRoutes from "./routes/parent/family.routes";
import parentAuthRoutes from "./routes/parent/auth.routes";
import parentDailyReportRoutes from "./routes/parent/parentDailyReport.routes";

// Initialize environment variables
dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 5000;

// Global Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

// 🌟   Dashboard Admin   🌟
app.use("/api/auth", authRoutes);
app.use("/api/admin/roles", roleRoutes);
app.use("/api/admin/super-admins", superAdminRoutes);
app.use("/api/admin/nurseries", nurseryRoutes);
app.use("/api/admin/subscription-plans", subscriptionPlanRoutes);
app.use("/api/admin/nursery-subscriptions", nurserySubscriptionRoutes);
app.use("/api/admin/weekly-activities", nurseryWeeklyActivityRoutes);
app.use("/api/admin/permissions", permissionRoutes);
app.use("/api/admin/media", mediaRoutes);
app.use("/api/admin/users", userRoutes);
app.use("/api/staff", userAuthRoutes);

// 🌟   Dashboard Nursery   🌟
app.use("/api/nursery/classrooms", classroomRoutes);
app.use("/api/nursery/children", childRoutes);
app.use("/api/nursery/parents", parentRoutes);
app.use("/api/nursery/class-teachers", classTeacherRoutes);
app.use("/api/nursery/class-programs", classProgramRoutes);
app.use("/api/nursery/class-program-activities", classProgramActivityRoutes);
app.use("/api/nursery/child-attendances", childAttendanceRoutes);
app.use("/api/nursery/child-daily-reports", childDailyReportRoutes);
app.use("/api/nursery/announcements", announcementRoutes);
app.use("/api/nursery/child-invoices", childInvoiceRoutes);
app.use("/api/nursery/child-media", childMediaRoutes);
app.use("/api/nursery/child-weekly-observations", childWeeklyObservationRoutes);
app.use("/api/nursery/dashboard", dashboardRoutes);
app.use("/api/nursery/notifications", notificationRoutes);


// 🌟   App (Parent)   🌟
app.use("/api/parent/mobile", familyRoutes);
app.use("/api/parents/auth", parentAuthRoutes);
app.use("/api/parent/daily-reports", parentDailyReportRoutes);

// Health Check Route
app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Welcome to Hadante API!",
  });
});

// Initialize Database Connection and Start Server
AppDataSource.initialize()
  .then(async () => {
    console.log("✅ Database connected successfully!");

    // Run initial seeder for the first Super Admin
    await seedInitialData();

    app.listen(PORT, () => {
      console.log(`🚀 Server is running on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("❌ Database connection failed. Error details:", error);
  });
