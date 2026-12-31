import { Router, Response } from "express";
import { verifyParent, ParentAuthRequest } from "../../middlewares/parent/authParent.middleware";
import { FamilyService } from "../../services/parent/family.service";

const router = Router();

function calendarDay(value: unknown): value is string {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const day = new Date(value);
    return Number.isFinite(day.valueOf()) && day.toISOString().startsWith(value);
}

router.use(verifyParent, async (req: ParentAuthRequest, res, next) => {
    const claims = req.parent;
    if (!process.env.JWT_SECRET || !claims || !Number.isSafeInteger(claims.parentId) ||
        !Number.isSafeInteger(claims.nurseryId)) {
        return res.sendStatus(401);
    }
    const family = new FamilyService(claims.parentId, claims.nurseryId);
    const account = await family.account();
    if (!account) return res.sendStatus(401);
    res.locals.family = family;
    res.locals.account = account;
    next();
});

router.get("/me", (_, res) => res.json(res.locals.account));
router.get("/nursery", (_, res) => res.json(res.locals.account.nursery));

function familyOf(res: Response): FamilyService {
    return res.locals.family;
}

router.get("/children", async (req, res) => res.json(await familyOf(res).children()));
router.get("/attendance", async (req, res) => {
    if (!calendarDay(req.query.date)) return res.sendStatus(400);
    res.json(await familyOf(res).attendance(req.query.date));
});
router.get("/announcements", async (req, res) => res.json(await familyOf(res).announcements()));
router.get("/invoices", async (req, res) => res.json(await familyOf(res).invoices()));

router.use("/children/:id", async (req, res, next) => {
    const id = Number(req.params.id);
    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(id) || id > 2147483647) {
        return res.sendStatus(400);
    }
    const [child] = await familyOf(res).children(id);
    if (!child) return res.sendStatus(404);
    res.locals.child = child;
    next();
});

router.get("/children/:id", (_, res) => res.json(res.locals.child));
router.get("/children/:id/weekly-notes", async (req, res) => {
    if (!calendarDay(req.query.week)) return res.sendStatus(400);
    res.json(await familyOf(res).weekly(res.locals.child.id, req.query.week));
});
router.get("/children/:id/schedule", async (req, res) => {
    if (!calendarDay(req.query.date)) return res.sendStatus(400);
    const { classroom } = res.locals.child;
    const activities = classroom ? await familyOf(res).schedule(classroom.id, req.query.date) : [];
    res.json({ classroomName: classroom?.name ?? null, activities });
});

export default router;
