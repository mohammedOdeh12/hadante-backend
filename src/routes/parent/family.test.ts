import "reflect-metadata";
import { strict as assert } from "node:assert";
import test from "node:test";
import { once } from "node:events";
import express from "express";
import bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import { AppDataSource as db } from "../../config/database";
import family from "../../routes/parent/family.routes";
import login from "../../routes/parent/auth.routes";
import reports from "../../routes/parent/parentDailyReport.routes";

test("parent routes isolate families and nurseries", async t => {
    // Use a dedicated local test database. Never inherit the development connection.
    assert.equal(process.env.DB_HOST, "127.0.0.1");
    assert.equal(process.env.DB_DATABASE, "hadante_parent_test");
    assert.ok(process.env.DB_PASSWORD);
    assert.ok(Number(process.env.DB_PORT) > 0);
    process.env.JWT_SECRET = randomUUID();
    db.setOptions({
        host: "127.0.0.1", port: Number(process.env.DB_PORT),
        database: "hadante_parent_test", synchronize: true
    });
    await db.initialize();
    t.after(() => db.destroy());
    const app = express();
    app.use(express.json());
    app.use("/api/parents/auth", login);
    app.use("/api/parent/daily-reports", reports);
    app.use("/api/parent/mobile", family);
    const server = app.listen(0, "127.0.0.1");
    t.after(() => server.close());
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const base = "http://127.0.0.1:" + address.port + "/api/";
    const save = async (entity: string, fields: object) =>
        db.getRepository(entity).save(fields) as Promise<{ id: number }>;
    const tag = randomUUID();
    const nursery = await save("Nursery", { name: "A", email: tag + "@example.org" });
    const other = await save("Nursery", { name: "B", email: tag + "b@example.org" });
    const password = await bcrypt.hash(tag, 4);
    const phone = "05" + String(Date.now()).slice(-8);
    const names = { firstName: "Demo", lastName: "Family" };
    const parent = await save("Parent", { ...names, phone, password, nursery });
    const stranger = await save("Parent", { ...names, phone: phone+"1", password, nursery });
    const classroom = await save("Classroom", { name: "Room", nursery });
    const child = await save("Child", { ...names, nursery, parent, classroom });
    const siblingOfOther = await save("Child", { ...names, nursery, parent: stranger });
    await save("Child", { ...names, nursery: other, parent });
    const date = "2026-11-22";
    await save("ChildDailyReport", { date, child, nursery, notes: "Visible", aiSummary: "draft" });
    await save("ChildWeeklyObservation", { child, nursery, weekStartDate: date, weekEndDate: "2026-11-26", generalNotes: "Hello" });
    const classProgram = await save("ClassProgram", { classroom, nursery, name: "Plan", startDate: date, endDate: "2026-12-31" });
    await save("ClassProgramActivity", { classProgram, nursery, dayOfWeek: "Sunday", startTime: "08:00", endTime: "09:00", name: "Read" });
    for (const kid of [child, siblingOfOther]) {
        await save("ChildAttendance", { child: kid, nursery, date, status: "present" });
        await save("ChildInvoice", { child: kid, nursery, title: "Tuition", amount: 25, dueDate: date, invoiceNumber: tag + kid.id });
    }
    for (const scope of [{ nursery }, { nursery, classroom }, { nursery: other }, { nursery, classroom: await save("Classroom", { nursery, name: "Private" }) }]) {
        await save("Announcement", { ...scope, title: "News", content: "Hello" });
    }
    const response = await fetch(base + "parents/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone, password: tag })
    });
    assert.equal(response.status, 200);
    const { token } = await response.json();
    const get = async (path: string, status = 200) => {
        const result = await fetch(base + "parent/" + path, { headers: { Authorization: "Bearer " + token } });
        assert.equal(result.status, status, path);
        if (status === 200) return result.json();
    };
    assert.equal((await fetch(base + "parent/mobile/me")).status, 401);
    const profile = await get("mobile/me");
    assert.equal(profile.id, parent.id);
    assert.ok(!("password" in profile));
    assert.equal((await get("mobile/nursery")).id, nursery.id);
    assert.equal((await get("mobile/children")).length, 1);
    assert.equal((await get("mobile/children/" + child.id)).classroom.name, "Room");
    assert.equal((await get("mobile/attendance?date=" + date)).length, 1);
    assert.equal((await get("mobile/invoices")).length, 1);
    assert.equal((await get("mobile/announcements")).length, 2);
    assert.equal((await get("mobile/children/" + child.id + "/weekly-notes?week=" + date))[0].generalNotes, "Hello");
    assert.equal((await get("mobile/children/" + child.id + "/schedule?date=" + date)).activities.length, 1);
    const report = await get("daily-reports/child/" + child.id + "?date=" + date);
    assert.equal(report.data[0].notes, "Visible");
    assert.equal(report.data[0].aiSummary, null);
    await get("mobile/attendance?date=2026-02-31", 400);
    for (const suffix of ["", "/weekly-notes?week=" + date, "/schedule?date=" + date]) {
        await get("mobile/children/" + siblingOfOther.id + suffix, 404);
    }
    await db.getRepository("Parent").update(parent.id, { isActive: false });
    await get("mobile/me", 401);
});