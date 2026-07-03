import { Router, type IRouter } from "express";
import { eq, sql, and, desc, gte } from "drizzle-orm";
import { db, schoolGroupsTable, schoolsTable, studentsTable, staffTable, campusRoyaltySettingsTable, campusRoyaltyRecordsTable, campusRoyaltyPaymentLogsTable, feeInvoicesTable, royaltyNotificationsTable } from "@workspace/db";
import { getCtx, requireAuth } from "../lib/auth";

const router: IRouter = Router();

function isPO(req: any) {
  return getCtx(req)?.user?.isPlatformOwner === true;
}

// ── Group CRUD (Platform Owner only) ─────────────────────────────────────────

router.get("/admin/campus-groups", requireAuth, async (req, res): Promise<void> => {
  if (!isPO(req)) { res.status(403).json({ error: "Forbidden" }); return; }
  const groups = await db.select().from(schoolGroupsTable).orderBy(schoolGroupsTable.createdAt);
  const campuses = await db.select({
    id: schoolsTable.id, name: schoolsTable.name, slug: schoolsTable.slug,
    subscriptionStatus: schoolsTable.subscriptionStatus, campusGroupId: schoolsTable.campusGroupId,
    logoUrl: schoolsTable.logoUrl, address: schoolsTable.address,
  }).from(schoolsTable).where(sql`${schoolsTable.campusGroupId} IS NOT NULL`);

  const result = groups.map(g => ({
    ...g,
    campuses: campuses.filter(c => c.campusGroupId === g.id),
  }));
  res.json(result);
});

router.post("/admin/campus-groups", requireAuth, async (req, res): Promise<void> => {
  if (!isPO(req)) { res.status(403).json({ error: "Forbidden" }); return; }
  const { name, code, description, headOfficeSchoolId, contactPerson, contactEmail, contactPhone } = req.body;
  if (!name || !code) { res.status(400).json({ error: "name and code are required" }); return; }
  try {
    const [group] = await db.insert(schoolGroupsTable).values({
      name, code: code.trim().toUpperCase(),
      description: description || null,
      headOfficeSchoolId: headOfficeSchoolId || null,
      contactPerson: contactPerson || null,
      contactEmail: contactEmail || null,
      contactPhone: contactPhone || null,
    }).returning();
    res.json(group);
  } catch (err: any) {
    if (err.message?.includes("unique")) { res.status(409).json({ error: "Group code already exists" }); return; }
    throw err;
  }
});

router.patch("/admin/campus-groups/:id", requireAuth, async (req, res): Promise<void> => {
  if (!isPO(req)) { res.status(403).json({ error: "Forbidden" }); return; }
  const { id } = req.params;
  const { name, description, headOfficeSchoolId, contactPerson, contactEmail, contactPhone } = req.body;
  const [updated] = await db.update(schoolGroupsTable)
    .set({ name, description, headOfficeSchoolId: headOfficeSchoolId || null, contactPerson, contactEmail, contactPhone })
    .where(eq(schoolGroupsTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/campus-groups/:id", requireAuth, async (req, res): Promise<void> => {
  if (!isPO(req)) { res.status(403).json({ error: "Forbidden" }); return; }
  const { id } = req.params;
  await db.update(schoolsTable).set({ campusGroupId: null }).where(eq(schoolsTable.campusGroupId, id));
  await db.delete(schoolGroupsTable).where(eq(schoolGroupsTable.id, id));
  res.json({ ok: true });
});

// ── Campus assignment ─────────────────────────────────────────────────────────

router.post("/admin/campus-groups/:groupId/assign", requireAuth, async (req, res): Promise<void> => {
  if (!isPO(req)) { res.status(403).json({ error: "Forbidden" }); return; }
  const { groupId } = req.params;
  const { schoolId } = req.body;
  if (!schoolId) { res.status(400).json({ error: "schoolId required" }); return; }
  const [updated] = await db.update(schoolsTable).set({ campusGroupId: groupId })
    .where(eq(schoolsTable.id, schoolId)).returning();
  if (!updated) { res.status(404).json({ error: "School not found" }); return; }
  res.json(updated);
});

router.delete("/admin/campus-groups/:groupId/campuses/:schoolId", requireAuth, async (req, res): Promise<void> => {
  if (!isPO(req)) { res.status(403).json({ error: "Forbidden" }); return; }
  const { schoolId } = req.params;
  await db.update(schoolsTable).set({ campusGroupId: null }).where(eq(schoolsTable.id, schoolId));
  res.json({ ok: true });
});

// ── Group aggregate stats (Platform Owner) ────────────────────────────────────

router.get("/admin/campus-groups/:groupId/stats", requireAuth, async (req, res): Promise<void> => {
  if (!isPO(req)) { res.status(403).json({ error: "Forbidden" }); return; }
  const { groupId } = req.params;

  const campuses = await db.select({ id: schoolsTable.id, name: schoolsTable.name, slug: schoolsTable.slug,
    subscriptionStatus: schoolsTable.subscriptionStatus, logoUrl: schoolsTable.logoUrl,
    address: schoolsTable.address, monthlyPrice: schoolsTable.monthlyPrice,
  }).from(schoolsTable).where(eq(schoolsTable.campusGroupId, groupId));

  if (!campuses.length) { res.json({ campuses: [], totals: { students: 0, staff: 0, revenue: 0 } }); return; }

  const campusIds = campuses.map(c => c.id);

  const studentCounts = await db.select({
    schoolId: studentsTable.schoolId,
    count: sql<number>`count(*)::int`,
  }).from(studentsTable)
    .where(sql`${studentsTable.schoolId} = ANY(${sql`ARRAY[${sql.join(campusIds.map(id => sql`${id}::uuid`), sql`, `)}]`})`)
    .groupBy(studentsTable.schoolId);

  const staffCounts = await db.select({
    schoolId: staffTable.schoolId,
    count: sql<number>`count(*)::int`,
  }).from(staffTable)
    .where(sql`${staffTable.schoolId} = ANY(${sql`ARRAY[${sql.join(campusIds.map(id => sql`${id}::uuid`), sql`, `)}]`})`)
    .groupBy(staffTable.schoolId);

  const scMap = Object.fromEntries(studentCounts.map(r => [r.schoolId, r.count]));
  const stMap = Object.fromEntries(staffCounts.map(r => [r.schoolId, r.count]));

  const campusStats = campuses.map(c => ({
    ...c,
    studentCount: scMap[c.id] ?? 0,
    staffCount: stMap[c.id] ?? 0,
  }));

  const totals = {
    students: campusStats.reduce((s, c) => s + c.studentCount, 0),
    staff: campusStats.reduce((s, c) => s + c.staffCount, 0),
    revenue: campuses.filter(c => c.subscriptionStatus === "active").reduce((s, c) => s + c.monthlyPrice, 0),
    campuses: campuses.length,
  };

  res.json({ campuses: campusStats, totals });
});

// ── School-admin: campus group view ──────────────────────────────────────────

router.get("/campus/group-info", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.json(null); return; }

  const [group] = await db.select().from(schoolGroupsTable).where(eq(schoolGroupsTable.id, school.campusGroupId));
  res.json(group ?? null);
});

router.get("/campus/stats", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.json(null); return; }

  const campuses = await db.select({
    id: schoolsTable.id, name: schoolsTable.name, slug: schoolsTable.slug,
    subscriptionStatus: schoolsTable.subscriptionStatus, logoUrl: schoolsTable.logoUrl,
    address: schoolsTable.address,
  }).from(schoolsTable).where(eq(schoolsTable.campusGroupId, school.campusGroupId));

  const campusIds = campuses.map(c => c.id);
  if (!campusIds.length) { res.json({ campuses: [], totals: { students: 0, staff: 0 } }); return; }

  const studentCounts = await db.select({
    schoolId: studentsTable.schoolId,
    count: sql<number>`count(*)::int`,
  }).from(studentsTable)
    .where(sql`${studentsTable.schoolId} = ANY(${sql`ARRAY[${sql.join(campusIds.map(id => sql`${id}::uuid`), sql`, `)}]`})`)
    .groupBy(studentsTable.schoolId);

  const staffCounts = await db.select({
    schoolId: staffTable.schoolId,
    count: sql<number>`count(*)::int`,
  }).from(staffTable)
    .where(sql`${staffTable.schoolId} = ANY(${sql`ARRAY[${sql.join(campusIds.map(id => sql`${id}::uuid`), sql`, `)}]`})`)
    .groupBy(staffTable.schoolId);

  const scMap = Object.fromEntries(studentCounts.map(r => [r.schoolId, r.count]));
  const stMap = Object.fromEntries(staffCounts.map(r => [r.schoolId, r.count]));

  const campusStats = campuses.map(c => ({
    ...c,
    studentCount: scMap[c.id] ?? 0,
    staffCount: stMap[c.id] ?? 0,
    isCurrent: c.id === ctx.schoolId,
  }));

  const totals = {
    students: campusStats.reduce((s, c) => s + c.studentCount, 0),
    staff: campusStats.reduce((s, c) => s + c.staffCount, 0),
    campuses: campuses.length,
  };

  res.json({ campuses: campusStats, totals });
});

// ── Head office: add new campus ───────────────────────────────────────────────

router.post("/campus/add-campus", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.status(400).json({ error: "This school is not in a campus group" }); return; }

  const [group] = await db.select().from(schoolGroupsTable).where(eq(schoolGroupsTable.id, school.campusGroupId));
  if (!group) { res.status(404).json({ error: "Campus group not found" }); return; }
  if (group.headOfficeSchoolId !== ctx.schoolId) {
    res.status(403).json({ error: "Only the designated head office school can add campuses" }); return;
  }

  const { name, address, phone, email } = req.body;
  if (!name?.trim()) { res.status(400).json({ error: "Campus name is required" }); return; }

  const base = (name as string).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  async function tryInsert(slug: string): Promise<any> {
    return db.insert(schoolsTable).values({
      name: (name as string).trim(),
      slug,
      address: address?.trim() || null,
      phone: phone?.trim() || null,
      email: email?.trim() || null,
      subscriptionStatus: "trial",
      campusGroupId: school.campusGroupId,
    }).returning();
  }

  try {
    const slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    const [created] = await tryInsert(slug);
    res.json(created);
  } catch (err: any) {
    if (err.message?.includes("unique")) {
      const slug2 = `${base}-${Math.random().toString(36).slice(2, 8)}`;
      const [created] = await tryInsert(slug2);
      res.json(created);
    } else { throw err; }
  }
});

// ── Student transfer ──────────────────────────────────────────────────────────

router.post("/campus/transfer/student", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const { studentId, targetSchoolId, notes } = req.body;
  if (!studentId || !targetSchoolId) { res.status(400).json({ error: "studentId and targetSchoolId required" }); return; }

  const [fromSchool] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  const [toSchool] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, targetSchoolId));

  if (!fromSchool?.campusGroupId || fromSchool.campusGroupId !== toSchool?.campusGroupId) {
    res.status(400).json({ error: "Target school is not in the same campus group" }); return;
  }

  const [student] = await db.select().from(studentsTable)
    .where(eq(studentsTable.id, studentId));
  if (!student || student.schoolId !== ctx.schoolId) {
    res.status(404).json({ error: "Student not found in this school" }); return;
  }

  const newAdmissionNo = `XFER-${student.admissionNo ?? studentId.slice(0, 8)}`;
  const [transferred] = await db.update(studentsTable)
    .set({
      schoolId: targetSchoolId,
      admissionNo: newAdmissionNo,
      classId: null as any,
      sectionId: null as any,
      status: "active",
    })
    .where(eq(studentsTable.id, studentId))
    .returning();

  res.json({ ok: true, student: transferred, notes });
});

// ── Staff transfer ────────────────────────────────────────────────────────────

router.post("/campus/transfer/staff", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const { staffId, targetSchoolId, notes } = req.body;
  if (!staffId || !targetSchoolId) { res.status(400).json({ error: "staffId and targetSchoolId required" }); return; }

  const [fromSchool] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  const [toSchool] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, targetSchoolId));

  if (!fromSchool?.campusGroupId || fromSchool.campusGroupId !== toSchool?.campusGroupId) {
    res.status(400).json({ error: "Target school is not in the same campus group" }); return;
  }

  const [staffMember] = await db.select().from(staffTable).where(eq(staffTable.id, staffId));
  if (!staffMember || staffMember.schoolId !== ctx.schoolId) {
    res.status(404).json({ error: "Staff member not found in this school" }); return;
  }

  const [transferred] = await db.update(staffTable)
    .set({ schoolId: targetSchoolId })
    .where(eq(staffTable.id, staffId))
    .returning();

  res.json({ ok: true, staff: transferred, notes });
});

// ── Royalty Settings ──────────────────────────────────────────────────────────

router.get("/campus/royalty/settings", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.json(null); return; }

  const [settings] = await db.select().from(campusRoyaltySettingsTable)
    .where(eq(campusRoyaltySettingsTable.groupId, school.campusGroupId));
  res.json(settings ?? null);
});

router.post("/campus/royalty/settings", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.status(400).json({ error: "Not in a campus group" }); return; }

  const [group] = await db.select().from(schoolGroupsTable).where(eq(schoolGroupsTable.id, school.campusGroupId));
  if (group?.headOfficeSchoolId !== ctx.schoolId) {
    res.status(403).json({ error: "Only the head office can manage royalty settings" }); return;
  }

  const { royaltyType, amount, currency, dueDayOfMonth, reminderDays, notes } = req.body;
  if (!["fixed", "per_student", "pct_student_fee"].includes(royaltyType)) {
    res.status(400).json({ error: "royaltyType must be fixed, per_student, or pct_student_fee" }); return;
  }
  const dueDay = Number(dueDayOfMonth);
  if (!dueDay || dueDay < 1 || dueDay > 28) {
    res.status(400).json({ error: "dueDayOfMonth must be between 1 and 28" }); return;
  }
  const remDays = reminderDays !== undefined ? Number(reminderDays) : 3;
  if (remDays < 1 || remDays > 30) {
    res.status(400).json({ error: "reminderDays must be between 1 and 30" }); return;
  }

  const [existing] = await db.select().from(campusRoyaltySettingsTable)
    .where(eq(campusRoyaltySettingsTable.groupId, school.campusGroupId));

  if (existing) {
    const [updated] = await db.update(campusRoyaltySettingsTable)
      .set({ royaltyType, amount: Number(amount) || 0, currency: currency || "PKR",
        dueDayOfMonth: dueDay, reminderDays: remDays, notes: notes || null,
        updatedAt: new Date() })
      .where(eq(campusRoyaltySettingsTable.groupId, school.campusGroupId))
      .returning();
    res.json(updated);
  } else {
    const [created] = await db.insert(campusRoyaltySettingsTable)
      .values({ groupId: school.campusGroupId, royaltyType, amount: Number(amount) || 0,
        currency: currency || "PKR", dueDayOfMonth: dueDay, reminderDays: remDays,
        notes: notes || null })
      .returning();
    res.json(created);
  }
});

// ── Royalty Records ───────────────────────────────────────────────────────────

router.get("/campus/royalty/records", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.json([]); return; }

  const [group] = await db.select().from(schoolGroupsTable).where(eq(schoolGroupsTable.id, school.campusGroupId));
  const isHeadOffice = group?.headOfficeSchoolId === ctx.schoolId;

  const today = new Date().toISOString().slice(0, 10);

  let records;
  if (isHeadOffice) {
    records = await db.select().from(campusRoyaltyRecordsTable)
      .where(eq(campusRoyaltyRecordsTable.groupId, school.campusGroupId))
      .orderBy(campusRoyaltyRecordsTable.year, campusRoyaltyRecordsTable.month);
  } else {
    records = await db.select().from(campusRoyaltyRecordsTable)
      .where(and(
        eq(campusRoyaltyRecordsTable.groupId, school.campusGroupId),
        eq(campusRoyaltyRecordsTable.schoolId, ctx.schoolId),
      ))
      .orderBy(campusRoyaltyRecordsTable.year, campusRoyaltyRecordsTable.month);
  }

  const campuses = await db.select({ id: schoolsTable.id, name: schoolsTable.name })
    .from(schoolsTable).where(eq(schoolsTable.campusGroupId, school.campusGroupId));
  const campusMap = Object.fromEntries(campuses.map(c => [c.id, c.name]));

  const enriched = records.map(r => ({
    ...r,
    status: r.status === "paid" ? "paid"
      : r.status === "submitted" ? "submitted"
      : (r.dueDate && r.dueDate < today) ? "overdue"
      : r.status,
    campusName: campusMap[r.schoolId] ?? "Unknown",
  }));

  res.json(enriched);
});

router.post("/campus/royalty/generate", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.status(400).json({ error: "Not in a campus group" }); return; }

  const [group] = await db.select().from(schoolGroupsTable).where(eq(schoolGroupsTable.id, school.campusGroupId));
  if (group?.headOfficeSchoolId !== ctx.schoolId) {
    res.status(403).json({ error: "Only the head office can generate royalty records" }); return;
  }

  const [settings] = await db.select().from(campusRoyaltySettingsTable)
    .where(eq(campusRoyaltySettingsTable.groupId, school.campusGroupId));
  if (!settings) { res.status(400).json({ error: "Configure royalty settings first" }); return; }

  const { month, year } = req.body;
  const now = new Date();
  const targetMonth: number = Number(month) || (now.getMonth() + 1);
  const targetYear: number = Number(year) || now.getFullYear();

  const campuses = await db.select({ id: schoolsTable.id })
    .from(schoolsTable)
    .where(and(
      eq(schoolsTable.campusGroupId, school.campusGroupId),
      sql`${schoolsTable.id} != ${ctx.schoolId}`,
    ));

  const existing = await db.select({ schoolId: campusRoyaltyRecordsTable.schoolId })
    .from(campusRoyaltyRecordsTable)
    .where(and(
      eq(campusRoyaltyRecordsTable.groupId, school.campusGroupId),
      eq(campusRoyaltyRecordsTable.month, targetMonth),
      eq(campusRoyaltyRecordsTable.year, targetYear),
    ));
  const existingIds = new Set(existing.map(r => r.schoolId));

  const toCreate = campuses.filter(c => !existingIds.has(c.id));
  if (!toCreate.length) {
    res.json({ created: 0, message: "Records already exist for all campuses this month" }); return;
  }

  const campusIds = toCreate.map(c => c.id);
  const campusIdSql = sql`ARRAY[${sql.join(campusIds.map(id => sql`${id}::uuid`), sql`, `)}]`;

  const studentCounts = await db.select({
    schoolId: studentsTable.schoolId,
    count: sql<number>`count(*)::int`,
  }).from(studentsTable)
    .where(sql`${studentsTable.schoolId} = ANY(${campusIdSql})`)
    .groupBy(studentsTable.schoolId);
  const scMap = Object.fromEntries(studentCounts.map(r => [r.schoolId, r.count]));

  // For pct_student_fee: sum (amount - concession_amount) per campus for target month
  let feeNetMap: Record<string, number> = {};
  if (settings.royaltyType === "pct_student_fee") {
    const feeNetTotals = await db.select({
      schoolId: feeInvoicesTable.schoolId,
      netTotal: sql<number>`COALESCE(SUM(${feeInvoicesTable.amount} - ${feeInvoicesTable.concessionAmount}), 0)`,
    }).from(feeInvoicesTable)
      .where(sql`
        ${feeInvoicesTable.schoolId} = ANY(${campusIdSql})
        AND EXTRACT(MONTH FROM ${feeInvoicesTable.createdAt}) = ${targetMonth}
        AND EXTRACT(YEAR  FROM ${feeInvoicesTable.createdAt}) = ${targetYear}
      `)
      .groupBy(feeInvoicesTable.schoolId);
    feeNetMap = Object.fromEntries(feeNetTotals.map(r => [r.schoolId, Number(r.netTotal)]));
  }

  const dueDateStr = `${targetYear}-${String(targetMonth).padStart(2, "0")}-${String(settings.dueDayOfMonth).padStart(2, "0")}`;

  const rows = toCreate.map(c => {
    const studentCount = scMap[c.id] ?? 0;
    let amountDue: number;
    if (settings.royaltyType === "per_student") {
      amountDue = settings.amount * studentCount;
    } else if (settings.royaltyType === "pct_student_fee") {
      const netFees = feeNetMap[c.id] ?? 0;
      amountDue = parseFloat(((settings.amount / 100) * netFees).toFixed(2));
    } else {
      amountDue = settings.amount;
    }
    return {
      groupId: school.campusGroupId!,
      schoolId: c.id,
      month: targetMonth,
      year: targetYear,
      amountDue,
      amountPaid: 0,
      status: "pending",
      dueDate: dueDateStr,
    };
  });

  await db.insert(campusRoyaltyRecordsTable).values(rows);
  res.json({ created: rows.length });
});

// ── Branch: submit payment evidence ──────────────────────────────────────────

router.post("/campus/royalty/records/:id/submit", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const { id } = req.params;
  const { ref, paymentDate, amount, receiptUrl } = req.body;
  if (!ref?.trim()) { res.status(400).json({ error: "Payment reference is required" }); return; }
  if (!paymentDate) { res.status(400).json({ error: "Payment date is required" }); return; }
  if (!amount || Number(amount) <= 0) { res.status(400).json({ error: "Amount must be greater than 0" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.status(400).json({ error: "Not in a campus group" }); return; }

  const [record] = await db.select().from(campusRoyaltyRecordsTable)
    .where(and(
      eq(campusRoyaltyRecordsTable.id, id),
      eq(campusRoyaltyRecordsTable.schoolId, ctx.schoolId),
      eq(campusRoyaltyRecordsTable.groupId, school.campusGroupId),
    ));
  if (!record) { res.status(404).json({ error: "Record not found" }); return; }
  if (record.status === "paid") { res.status(400).json({ error: "This record is already paid" }); return; }

  const [updated] = await db.update(campusRoyaltyRecordsTable)
    .set({
      status: "submitted",
      submittedRef: ref.trim(),
      submittedDate: paymentDate,
      submittedAmount: Number(amount),
      submittedAt: new Date(),
      rejectionNotes: null,
      notes: receiptUrl ? `Receipt: ${receiptUrl}` : record.notes,
    })
    .where(eq(campusRoyaltyRecordsTable.id, id))
    .returning();

  await db.insert(campusRoyaltyPaymentLogsTable).values({
    recordId: id,
    schoolId: ctx.schoolId,
    action: "submitted",
    actorName: school.name,
    amount: Number(amount),
    ref: ref.trim(),
    paymentDate,
    notes: receiptUrl ? `Receipt: ${receiptUrl}` : undefined,
  });

  // Notify head office
  const [group] = await db.select().from(schoolGroupsTable)
    .where(eq(schoolGroupsTable.id, school.campusGroupId));
  if (group?.headOfficeSchoolId) {
    await db.insert(royaltyNotificationsTable).values({
      groupId: school.campusGroupId,
      schoolId: group.headOfficeSchoolId,
      royaltyRecordId: id,
      type: "payment_submitted",
      title: "Payment Submitted for Review",
      message: `${school.name} submitted a royalty payment of ${Number(amount).toLocaleString()} for ${record.month}/${record.year}. Ref: ${ref.trim()}. Please review and approve.`,
    });
  }

  res.json(updated);
});

// ── Head office: approve submitted payment ────────────────────────────────────

router.post("/campus/royalty/records/:id/approve", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.status(400).json({ error: "Not in a campus group" }); return; }

  const [group] = await db.select().from(schoolGroupsTable).where(eq(schoolGroupsTable.id, school.campusGroupId));
  if (group?.headOfficeSchoolId !== ctx.schoolId) {
    res.status(403).json({ error: "Only the head office can approve payments" }); return;
  }

  const { id } = req.params;
  const { notes } = req.body;

  const [record] = await db.select().from(campusRoyaltyRecordsTable)
    .where(and(
      eq(campusRoyaltyRecordsTable.id, id),
      eq(campusRoyaltyRecordsTable.groupId, school.campusGroupId),
    ));
  if (!record) { res.status(404).json({ error: "Record not found" }); return; }
  if (record.status !== "submitted") { res.status(400).json({ error: "Record must be in submitted state to approve" }); return; }

  const [updated] = await db.update(campusRoyaltyRecordsTable)
    .set({
      status: "paid",
      amountPaid: record.submittedAmount ?? record.amountDue,
      paidAt: new Date(),
      notes: notes ?? record.notes,
      rejectionNotes: null,
    })
    .where(eq(campusRoyaltyRecordsTable.id, id))
    .returning();

  await db.insert(campusRoyaltyPaymentLogsTable).values({
    recordId: id,
    schoolId: ctx.schoolId,
    action: "approved",
    actorName: school.name,
    amount: record.submittedAmount ?? record.amountDue,
    ref: record.submittedRef ?? undefined,
    paymentDate: record.submittedDate ?? undefined,
    notes: notes ?? undefined,
  });

  res.json(updated);
});

// ── Head office: reject submitted payment ────────────────────────────────────

router.post("/campus/royalty/records/:id/reject", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.status(400).json({ error: "Not in a campus group" }); return; }

  const [group] = await db.select().from(schoolGroupsTable).where(eq(schoolGroupsTable.id, school.campusGroupId));
  if (group?.headOfficeSchoolId !== ctx.schoolId) {
    res.status(403).json({ error: "Only the head office can reject payments" }); return;
  }

  const { id } = req.params;
  const { notes } = req.body;
  if (!notes?.trim()) { res.status(400).json({ error: "Rejection notes are required" }); return; }

  const [record] = await db.select().from(campusRoyaltyRecordsTable)
    .where(and(
      eq(campusRoyaltyRecordsTable.id, id),
      eq(campusRoyaltyRecordsTable.groupId, school.campusGroupId),
    ));
  if (!record) { res.status(404).json({ error: "Record not found" }); return; }
  if (record.status !== "submitted") { res.status(400).json({ error: "Record must be in submitted state to reject" }); return; }

  const [updated] = await db.update(campusRoyaltyRecordsTable)
    .set({
      status: "pending",
      submittedRef: null,
      submittedDate: null,
      submittedAmount: null,
      submittedAt: null,
      rejectionNotes: notes.trim(),
    })
    .where(eq(campusRoyaltyRecordsTable.id, id))
    .returning();

  await db.insert(campusRoyaltyPaymentLogsTable).values({
    recordId: id,
    schoolId: ctx.schoolId,
    action: "rejected",
    actorName: school.name,
    notes: notes.trim(),
  });

  res.json(updated);
});

// ── Payment history log ───────────────────────────────────────────────────────

router.get("/campus/royalty/records/:id/history", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const { id } = req.params;

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.status(403).json({ error: "Not in a campus group" }); return; }

  const [record] = await db.select().from(campusRoyaltyRecordsTable)
    .where(and(
      eq(campusRoyaltyRecordsTable.id, id),
      eq(campusRoyaltyRecordsTable.groupId, school.campusGroupId),
    ));

  const [group] = await db.select().from(schoolGroupsTable).where(eq(schoolGroupsTable.id, school.campusGroupId));
  const isHeadOffice = group?.headOfficeSchoolId === ctx.schoolId;

  if (!record) { res.status(404).json({ error: "Record not found" }); return; }
  if (!isHeadOffice && record.schoolId !== ctx.schoolId) {
    res.status(403).json({ error: "Access denied" }); return;
  }

  const logs = await db.select().from(campusRoyaltyPaymentLogsTable)
    .where(eq(campusRoyaltyPaymentLogsTable.recordId, id))
    .orderBy(desc(campusRoyaltyPaymentLogsTable.createdAt));

  res.json(logs);
});

// ── Head office: mark paid directly (legacy / manual) ────────────────────────

router.patch("/campus/royalty/records/:id", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.status(400).json({ error: "Not in a campus group" }); return; }

  const [group] = await db.select().from(schoolGroupsTable).where(eq(schoolGroupsTable.id, school.campusGroupId));
  if (group?.headOfficeSchoolId !== ctx.schoolId) {
    res.status(403).json({ error: "Only the head office can update royalty records" }); return;
  }

  const { id } = req.params;
  const { status, amountPaid, notes } = req.body;

  const updateData: Record<string, any> = {};
  if (status) updateData.status = status;
  if (amountPaid !== undefined) updateData.amountPaid = Number(amountPaid);
  if (notes !== undefined) updateData.notes = notes;
  if (status === "paid") updateData.paidAt = new Date();

  const [updated] = await db.update(campusRoyaltyRecordsTable)
    .set(updateData)
    .where(and(
      eq(campusRoyaltyRecordsTable.id, id),
      eq(campusRoyaltyRecordsTable.groupId, school.campusGroupId),
    ))
    .returning();

  if (!updated) { res.status(404).json({ error: "Record not found" }); return; }

  if (status === "paid") {
    await db.insert(campusRoyaltyPaymentLogsTable).values({
      recordId: id,
      schoolId: ctx.schoolId,
      action: "marked_paid",
      actorName: school.name,
      amount: Number(amountPaid) || updated.amountDue,
      notes: notes ?? undefined,
    });
  }

  res.json(updated);
});

// ── Royalty Notifications ─────────────────────────────────────────────────────

router.get("/campus/royalty/notifications", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.json([]); return; }

  const notifications = await db
    .select()
    .from(royaltyNotificationsTable)
    .where(eq(royaltyNotificationsTable.schoolId, ctx.schoolId))
    .orderBy(desc(royaltyNotificationsTable.createdAt))
    .limit(50);

  res.json(notifications);
});

router.get("/campus/royalty/notifications/unread-count", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const [school] = await db.select().from(schoolsTable).where(eq(schoolsTable.id, ctx.schoolId));
  if (!school?.campusGroupId) { res.json({ count: 0 }); return; }

  const rows = await db
    .select({ id: royaltyNotificationsTable.id })
    .from(royaltyNotificationsTable)
    .where(
      and(
        eq(royaltyNotificationsTable.schoolId, ctx.schoolId),
        eq(royaltyNotificationsTable.isRead, false),
      ),
    );

  res.json({ count: rows.length });
});

router.patch("/campus/royalty/notifications/:id/read", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  const { id } = req.params;
  const [updated] = await db
    .update(royaltyNotificationsTable)
    .set({ isRead: true })
    .where(
      and(
        eq(royaltyNotificationsTable.id, id),
        eq(royaltyNotificationsTable.schoolId, ctx.schoolId),
      ),
    )
    .returning();

  if (!updated) { res.status(404).json({ error: "Notification not found" }); return; }
  res.json(updated);
});

router.post("/campus/royalty/notifications/mark-all-read", requireAuth, async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.schoolId) { res.status(403).json({ error: "No school context" }); return; }

  await db
    .update(royaltyNotificationsTable)
    .set({ isRead: true })
    .where(
      and(
        eq(royaltyNotificationsTable.schoolId, ctx.schoolId),
        eq(royaltyNotificationsTable.isRead, false),
      ),
    );

  res.json({ ok: true });
});

export default router;

