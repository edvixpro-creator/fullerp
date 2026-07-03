import { Router, type IRouter } from "express";
import { eq, and, isNull, count, or, sql } from "drizzle-orm";
import { z } from "zod";
import {
  db,
  studentsTable,
  staffTable,
  attendanceTable,
  classesTable,
  feeInvoicesTable,
  timetableTable,
  complianceIssuesTable,
  complianceSettingsTable,
  issueCommentsTable,
  schoolsTable,
} from "@workspace/db";
import { requireAuth, requireRole, requirePlatformOwner, getCtx } from "../lib/auth";

const router: IRouter = Router();

// ─── Detection Engine ────────────────────────────────────────────────────────

interface Detected {
  module: string;
  category: string;
  severity: string;
  description: string;
  affectedCount: number;
}

async function getIgnoredChecks(schoolId: string): Promise<Set<string>> {
  const [row] = await db
    .select({ ignoredChecks: complianceSettingsTable.ignoredChecks })
    .from(complianceSettingsTable)
    .where(eq(complianceSettingsTable.schoolId, schoolId));
  return new Set<string>((row?.ignoredChecks as string[]) ?? []);
}

async function detectIssues(schoolId: string): Promise<Detected[]> {
  const today = new Date().toISOString().slice(0, 10);
  const ignored = await getIgnoredChecks(schoolId);
  const results: Detected[] = [];

  const activeStudentCond = and(
    eq(studentsTable.schoolId, schoolId),
    eq(studentsTable.status, "active"),
  );
  const activeStaffCond = and(
    eq(staffTable.schoolId, schoolId),
    eq(staffTable.status, "active"),
  );

  // ── STUDENT CHECKS ────────────────────────────────────────────────────────
  const studentChecks: [string, string, string, ReturnType<typeof isNull>][] = [
    ["missing_dob", "critical", "Students missing Date of Birth", isNull(studentsTable.dateOfBirth)],
    ["missing_gender", "warning", "Students missing Gender", isNull(studentsTable.gender)],
    ["missing_guardian_phone", "critical", "Students missing Guardian Mobile Number", isNull(studentsTable.guardianPhone)],
    ["missing_father_cnic", "warning", "Students missing Father CNIC", isNull(studentsTable.fatherCnic)],
    ["missing_class", "critical", "Students not assigned to a Class", isNull(studentsTable.classId)],
    ["missing_photo", "warning", "Students missing Profile Photo", isNull(studentsTable.photoUrl)],
  ];
  for (const [category, severity, description, cond] of studentChecks) {
    if (ignored.has(category)) continue;
    const [{ c }] = await db
      .select({ c: count() })
      .from(studentsTable)
      .where(and(activeStudentCond, cond));
    if (Number(c) > 0)
      results.push({ module: "students", category, severity, description, affectedCount: Number(c) });
  }

  // ── STAFF CHECKS ──────────────────────────────────────────────────────────
  const staffChecks: [string, string, string, ReturnType<typeof isNull> | ReturnType<typeof or>][] = [
    ["missing_cnic", "critical", "Staff missing CNIC Number", isNull(staffTable.cnicNumber)],
    ["missing_dob", "warning", "Staff missing Date of Birth", isNull(staffTable.dateOfBirth)],
    ["missing_mobile", "warning", "Staff missing Mobile Number", isNull(staffTable.mobileNumber)],
    ["missing_photo", "warning", "Staff missing Profile Photo", isNull(staffTable.photoUrl)],
    ["missing_salary", "warning", "Staff with no Salary configured", or(isNull(staffTable.salary), sql`${staffTable.salary} = ''`)!],
    ["missing_department", "warning", "Staff missing Department", isNull(staffTable.department)],
    ["missing_designation", "info", "Staff missing Designation", isNull(staffTable.designation)],
    ["missing_bank", "info", "Staff missing Bank Account Information", isNull(staffTable.bankAccountNumber)],
  ];
  for (const [category, severity, description, cond] of staffChecks) {
    if (ignored.has(category)) continue;
    const [{ c }] = await db
      .select({ c: count() })
      .from(staffTable)
      .where(and(activeStaffCond, cond));
    if (Number(c) > 0)
      results.push({ module: "staff", category, severity, description, affectedCount: Number(c) });
  }

  // ── ATTENDANCE ────────────────────────────────────────────────────────────
  const allClasses = await db
    .select({ id: classesTable.id })
    .from(classesTable)
    .where(eq(classesTable.schoolId, schoolId));

  let classesNotMarked = 0;
  for (const cls of allClasses) {
    const [{ c }] = await db
      .select({ c: count() })
      .from(attendanceTable)
      .where(
        and(
          eq(attendanceTable.schoolId, schoolId),
          eq(attendanceTable.classId, cls.id),
          eq(attendanceTable.date, today),
        ),
      );
    if (Number(c) === 0) classesNotMarked++;
  }
  if (classesNotMarked > 0 && !ignored.has("attendance_not_marked")) {
    results.push({
      module: "attendance",
      category: "attendance_not_marked",
      severity: "critical",
      description: `Attendance not marked today for ${classesNotMarked} class${classesNotMarked === 1 ? "" : "es"}`,
      affectedCount: classesNotMarked,
    });
  }

  // ── FEE ───────────────────────────────────────────────────────────────────
  const allActiveStudents = await db
    .select({ id: studentsTable.id })
    .from(studentsTable)
    .where(activeStudentCond);

  if (allActiveStudents.length > 0 && !ignored.has("students_without_invoices")) {
    const withInvoices = await db
      .selectDistinct({ studentId: feeInvoicesTable.studentId })
      .from(feeInvoicesTable)
      .where(eq(feeInvoicesTable.schoolId, schoolId));
    const withInvoiceSet = new Set(withInvoices.map((r) => r.studentId));
    const noInvoiceCount = allActiveStudents.filter((s) => !withInvoiceSet.has(s.id)).length;
    if (noInvoiceCount > 0) {
      results.push({
        module: "fee",
        category: "students_without_invoices",
        severity: "warning",
        description: "Students with no fee invoices generated",
        affectedCount: noInvoiceCount,
      });
    }
  }

  return results;
}

async function computeHealth(schoolId: string) {
  const detected = await detectIssues(schoolId);
  const today = new Date().toISOString().slice(0, 10);

  // Student component (30%)
  const [{ totalStudents }] = await db
    .select({ totalStudents: count() })
    .from(studentsTable)
    .where(and(eq(studentsTable.schoolId, schoolId), eq(studentsTable.status, "active")));
  let studentScore = 1.0;
  if (Number(totalStudents) > 0) {
    const studentIssues = detected.filter((d) => d.module === "students");
    const keyFieldCount = 6;
    const totalMissing = studentIssues.reduce((s, i) => s + i.affectedCount, 0);
    studentScore = Math.max(0, 1 - totalMissing / (Number(totalStudents) * keyFieldCount));
  }

  // Staff component (20%)
  const [{ totalStaff }] = await db
    .select({ totalStaff: count() })
    .from(staffTable)
    .where(and(eq(staffTable.schoolId, schoolId), eq(staffTable.status, "active")));
  let staffScore = 1.0;
  if (Number(totalStaff) > 0) {
    const keyFields = ["missing_cnic", "missing_dob", "missing_mobile", "missing_photo"];
    const staffIssues = detected.filter((d) => d.module === "staff" && keyFields.includes(d.category));
    const totalMissing = staffIssues.reduce((s, i) => s + i.affectedCount, 0);
    staffScore = Math.max(0, 1 - totalMissing / (Number(totalStaff) * keyFields.length));
  }

  // Attendance component (25%)
  const allClasses = await db
    .select({ id: classesTable.id })
    .from(classesTable)
    .where(eq(classesTable.schoolId, schoolId));
  let classesNotMarked = 0;
  for (const cls of allClasses) {
    const [{ c }] = await db
      .select({ c: count() })
      .from(attendanceTable)
      .where(and(eq(attendanceTable.schoolId, schoolId), eq(attendanceTable.classId, cls.id), eq(attendanceTable.date, today)));
    if (Number(c) === 0) classesNotMarked++;
  }
  const attendanceScore = allClasses.length === 0 ? 1 : (allClasses.length - classesNotMarked) / allClasses.length;

  // Academic component (15%)
  const [{ timetableCount }] = await db
    .select({ timetableCount: count() })
    .from(timetableTable)
    .where(eq(timetableTable.schoolId, schoolId));
  const academicScore = Number(timetableCount) > 0 ? 0.85 : 0.5;

  // Fee component (10%)
  const feeIssue = detected.find((d) => d.module === "fee" && d.category === "students_without_invoices");
  const feeScore = Number(totalStudents) === 0 ? 1 : Math.max(0, 1 - (feeIssue?.affectedCount ?? 0) / Number(totalStudents));

  const total = studentScore * 30 + staffScore * 20 + attendanceScore * 25 + academicScore * 15 + feeScore * 10;

  return {
    total: Math.round(total),
    breakdown: {
      students: { score: Math.round(studentScore * 100), weight: 30 },
      staff: { score: Math.round(staffScore * 100), weight: 20 },
      attendance: { score: Math.round(attendanceScore * 100), weight: 25 },
      academic: { score: Math.round(academicScore * 100), weight: 15 },
      fee: { score: Math.round(feeScore * 100), weight: 10 },
    },
  };
}

async function upsertIssues(schoolId: string, detected: Detected[]) {
  const existing = await db
    .select()
    .from(complianceIssuesTable)
    .where(eq(complianceIssuesTable.schoolId, schoolId));

  const existingMap = new Map(existing.map((e) => [`${e.module}:${e.category}`, e]));
  const detectedKeys = new Set(detected.map((d) => `${d.module}:${d.category}`));

  for (const det of detected) {
    const key = `${det.module}:${det.category}`;
    const ex = existingMap.get(key);
    if (ex) {
      await db
        .update(complianceIssuesTable)
        .set({
          affectedCount: det.affectedCount,
          description: det.description,
          lastScannedAt: new Date(),
          updatedAt: new Date(),
          status: ex.status === "dismissed" ? "dismissed" : ex.status === "resolved" ? "open" : ex.status,
        })
        .where(eq(complianceIssuesTable.id, ex.id));
    } else {
      await db.insert(complianceIssuesTable).values({
        schoolId,
        module: det.module,
        category: det.category,
        severity: det.severity,
        description: det.description,
        affectedCount: det.affectedCount,
        status: "open",
        lastScannedAt: new Date(),
      });
    }
  }

  for (const ex of existing) {
    const key = `${ex.module}:${ex.category}`;
    if (!detectedKeys.has(key) && ex.status === "open") {
      await db
        .update(complianceIssuesTable)
        .set({ affectedCount: 0, status: "resolved", resolvedAt: new Date(), resolvedNote: "Auto-resolved by scan", updatedAt: new Date() })
        .where(eq(complianceIssuesTable.id, ex.id));
    }
  }
}

// ─── Routes ──────────────────────────────────────────────────────────────────

router.post("/compliance/scan", requireAuth, requireRole("school_admin", "platform_owner"), async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx.schoolId) { res.status(400).json({ error: "No school context" }); return; }
  const detected = await detectIssues(ctx.schoolId);
  await upsertIssues(ctx.schoolId, detected);
  const criticalCount = detected.filter((d) => d.severity === "critical").reduce((s, d) => s + 1, 0);
  const warningCount = detected.filter((d) => d.severity === "warning").reduce((s, d) => s + 1, 0);
  const infoCount = detected.filter((d) => d.severity === "info").reduce((s, d) => s + 1, 0);
  const health = await computeHealth(ctx.schoolId);
  res.json({ health, issues: detected, criticalCount, warningCount, infoCount });
});

router.get("/compliance/health", requireAuth, requireRole("school_admin", "platform_owner"), async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx.schoolId) { res.status(400).json({ error: "No school context" }); return; }
  const health = await computeHealth(ctx.schoolId);
  res.json(health);
});

router.get("/compliance/summary", requireAuth, requireRole("school_admin"), async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx.schoolId) { res.status(400).json({ error: "No school context" }); return; }
  const issues = await db
    .select()
    .from(complianceIssuesTable)
    .where(and(eq(complianceIssuesTable.schoolId, ctx.schoolId)));
  const criticalCount = issues.filter((i) => i.severity === "critical" && i.status !== "resolved" && i.status !== "dismissed").length;
  const warningCount = issues.filter((i) => i.severity === "warning" && i.status !== "resolved" && i.status !== "dismissed").length;
  res.json({ criticalCount, warningCount, issues: issues.filter((i) => i.status !== "resolved" && i.status !== "dismissed").slice(0, 20) });
});

// POST /compliance/issues — manually create a critical notification
const CreateIssueBody = z.object({
  module: z.string().min(1),
  category: z.string().min(1),
  severity: z.enum(["critical", "warning", "info"]).default("critical"),
  description: z.string().min(1),
  affectedCount: z.number().int().min(0).default(0),
  dueDate: z.string().nullable().optional(),
  assignedName: z.string().nullable().optional(),
});

router.post("/compliance/issues", requireAuth, requireRole("school_admin"), async (req, res): Promise<void> => {
  const parsed = CreateIssueBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const ctx = getCtx(req);
  if (!ctx.schoolId) { res.status(400).json({ error: "No school context" }); return; }
  const b = parsed.data;
  const [row] = await db.insert(complianceIssuesTable).values({
    schoolId: ctx.schoolId,
    module: b.module,
    category: b.category,
    severity: b.severity,
    description: b.description,
    affectedCount: b.affectedCount,
    status: b.assignedName ? "assigned" : "open",
    assignedName: b.assignedName || null,
    assignedAt: b.assignedName ? new Date() : null,
    dueDate: b.dueDate || null,
  }).returning();
  res.status(201).json(row);
});

router.get("/compliance/issues", requireAuth, requireRole("school_admin"), async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx.schoolId) { res.status(400).json({ error: "No school context" }); return; }
  const statusParam = (req.query.status as string | undefined) ?? "";
  const statuses = statusParam ? statusParam.split(",").map((s) => s.trim()).filter(Boolean) : [];
  let rows = await db
    .select()
    .from(complianceIssuesTable)
    .where(eq(complianceIssuesTable.schoolId, ctx.schoolId));
  if (statuses.length > 0) rows = rows.filter((r) => statuses.includes(r.status));
  res.json(rows);
});

const UpdateIssueBody = z.object({
  status: z.enum(["open", "assigned", "resolved", "dismissed"]).optional(),
  assignedTo: z.string().nullable().optional(),
  assignedName: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  resolvedNote: z.string().nullable().optional(),
});

router.patch("/compliance/issues/:id", requireAuth, requireRole("school_admin"), async (req, res): Promise<void> => {
  const { id } = req.params;
  const parsed = UpdateIssueBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const ctx = getCtx(req);
  if (!ctx.schoolId) { res.status(400).json({ error: "No school context" }); return; }
  const b = parsed.data;
  const now = new Date();
  const set: Record<string, unknown> = { updatedAt: now };
  if (b.status !== undefined) {
    set.status = b.status;
    if (b.status === "resolved") { set.resolvedAt = now; set.resolvedBy = ctx.userId; }
    if (b.status === "assigned") set.assignedAt = now;
  }
  if (b.assignedName !== undefined) set.assignedName = b.assignedName;
  if (b.assignedTo !== undefined) set.assignedTo = b.assignedTo;
  if (b.dueDate !== undefined) set.dueDate = b.dueDate;
  if (b.resolvedNote !== undefined) set.resolvedNote = b.resolvedNote;
  await db
    .update(complianceIssuesTable)
    .set(set)
    .where(and(eq(complianceIssuesTable.id, id), eq(complianceIssuesTable.schoolId, ctx.schoolId)));
  const [updated] = await db.select().from(complianceIssuesTable).where(eq(complianceIssuesTable.id, id));
  res.json(updated ?? {});
});

const AddCommentBody = z.object({ comment: z.string().min(1), authorName: z.string().optional() });

router.post("/compliance/issues/:id/comments", requireAuth, async (req, res): Promise<void> => {
  const { id } = req.params;
  const parsed = AddCommentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const ctx = getCtx(req);
  await db.insert(issueCommentsTable).values({
    issueId: id,
    authorId: ctx.userId,
    authorName: parsed.data.authorName ?? null,
    comment: parsed.data.comment,
  });
  res.json({ ok: true });
});

router.get("/compliance/issues/:id/comments", requireAuth, async (req, res): Promise<void> => {
  const { id } = req.params;
  const comments = await db
    .select()
    .from(issueCommentsTable)
    .where(eq(issueCommentsTable.issueId, id));
  res.json(comments);
});

// ─── Settings (thresholds + ignored checks) ──────────────────────────────────

router.get("/compliance/settings", requireAuth, requireRole("school_admin"), async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx.schoolId) { res.status(400).json({ error: "No school context" }); return; }
  const [row] = await db
    .select()
    .from(complianceSettingsTable)
    .where(eq(complianceSettingsTable.schoolId, ctx.schoolId));
  res.json({
    thresholds: (row?.thresholds as Record<string, number>) ?? {},
    ignoredChecks: (row?.ignoredChecks as string[]) ?? [],
  });
});

const UpdateSettingsBody = z.object({
  thresholds: z.record(z.string(), z.number()).optional(),
  ignoredChecks: z.array(z.string()).optional(),
});

router.put("/compliance/settings", requireAuth, requireRole("school_admin"), async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx.schoolId) { res.status(400).json({ error: "No school context" }); return; }
  const parsed = UpdateSettingsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { thresholds, ignoredChecks } = parsed.data;
  const [existing] = await db
    .select()
    .from(complianceSettingsTable)
    .where(eq(complianceSettingsTable.schoolId, ctx.schoolId));
  if (existing) {
    const set: Record<string, unknown> = { updatedAt: new Date() };
    if (thresholds !== undefined) set.thresholds = thresholds;
    if (ignoredChecks !== undefined) set.ignoredChecks = ignoredChecks;
    await db
      .update(complianceSettingsTable)
      .set(set)
      .where(eq(complianceSettingsTable.schoolId, ctx.schoolId));
  } else {
    await db.insert(complianceSettingsTable).values({
      schoolId: ctx.schoolId,
      thresholds: thresholds ?? {},
      ignoredChecks: ignoredChecks ?? [],
    });
  }
  const [row] = await db
    .select()
    .from(complianceSettingsTable)
    .where(eq(complianceSettingsTable.schoolId, ctx.schoolId));
  res.json({
    thresholds: (row?.thresholds as Record<string, number>) ?? {},
    ignoredChecks: (row?.ignoredChecks as string[]) ?? [],
  });
});

// Platform Owner: overview of all schools
router.get("/compliance/schools", requirePlatformOwner, async (req, res): Promise<void> => {
  const schools = await db.select({ id: schoolsTable.id, name: schoolsTable.name }).from(schoolsTable);
  const results = await Promise.all(
    schools.map(async (school) => {
      const issues = await db
        .select({ severity: complianceIssuesTable.severity, status: complianceIssuesTable.status })
        .from(complianceIssuesTable)
        .where(eq(complianceIssuesTable.schoolId, school.id));
      const active = issues.filter((i) => i.status !== "resolved" && i.status !== "dismissed");
      const critical = active.filter((i) => i.severity === "critical").length;
      const warning = active.filter((i) => i.severity === "warning").length;
      const healthStatus = critical > 10 ? "critical" : critical > 0 ? "warning" : warning > 5 ? "attention" : "healthy";
      let healthScore: number | null = null;
      let breakdown: Awaited<ReturnType<typeof computeHealth>>["breakdown"] | null = null;
      try {
        const health = await computeHealth(school.id);
        healthScore = health.total;
        breakdown = health.breakdown;
      } catch (err) {
        req.log.error({ schoolId: school.id, err }, "computeHealth failed for school overview");
        healthScore = null;
      }
      return { ...school, critical, warning, healthStatus, healthScore, breakdown };
    }),
  );
  res.json(results);
});

export default router;
