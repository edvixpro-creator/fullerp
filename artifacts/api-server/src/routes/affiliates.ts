import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { eq, desc, and, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  db,
  affiliatesTable,
  referralClicksTable,
  commissionsTable,
  affiliatePayoutsTable,
  commissionRulesTable,
  affiliateLeadsTable,
} from "@workspace/db";
import { getCtx } from "../lib/auth";
import { JWT_SECRET } from "./custom-auth";

const DEFAULT_AFFILIATE_PASSWORD = "EdvixPro@2024";

function isPO(req: Request, res: Response): boolean {
  const ctx = getCtx(req);
  if (!ctx?.user?.isPlatformOwner) { res.status(403).json({ error: "Forbidden" }); return false; }
  return true;
}

// ── Public router (registered before global requireAuth) ──────────────────────
export const publicAffiliatesRouter: IRouter = Router();

// ── Affiliate self-service router (uses affiliate JWT, not Clerk) ─────────────
export const affiliateSelfRouter: IRouter = Router();

const router: IRouter = Router();

// ── Helpers ───────────────────────────────────────────────────────────────────

function genCode(name: string): string {
  const base = name.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4).padEnd(4, "X");
  const rnd  = Math.floor(10000 + Math.random() * 89999);
  return `${base}${rnd}`;
}

function levelFromStats(referrals: number, earnings: number): string {
  if (earnings >= 100000 || referrals >= 100) return "platinum";
  if (earnings >= 50000  || referrals >= 50)  return "gold";
  if (earnings >= 10000  || referrals >= 20)  return "silver";
  return "bronze";
}

async function hashDefaultPassword(): Promise<string> {
  return bcrypt.hash(DEFAULT_AFFILIATE_PASSWORD, 10);
}

// ── Affiliate JWT middleware (replaces Clerk for affiliate self-service) ───────

interface AffiliateJWTPayload {
  type: "affiliate";
  affiliateId: string;
  email: string;
}

interface AffiliateRequest extends Request {
  affiliateJWT: AffiliateJWTPayload;
}

function requireAffiliateJWT(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers["authorization"];
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" }); return;
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as AffiliateJWTPayload;
    if (payload?.type !== "affiliate" || !payload.affiliateId) {
      res.status(401).json({ error: "Unauthorized" }); return;
    }
    (req as AffiliateRequest).affiliateJWT = payload;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
}

// Scope the affiliate-JWT guard to the /affiliate/me/* routes only. This router
// is mounted at "/" before the global requireAuth, so a path-less .use() here
// would intercept and 401 EVERY request (e.g. /schools, /admin/summary).
affiliateSelfRouter.use("/affiliate/me", requireAffiliateJWT);

// ── Helper: look up the calling affiliate from JWT ────────────────────────────

async function getAffBySelf(
  req: Request,
  res: Response,
): Promise<{ aff: import("@workspace/db").Affiliate | null }> {
  const { affiliateId } = (req as AffiliateRequest).affiliateJWT;
  const [aff] = await db.select().from(affiliatesTable).where(eq(affiliatesTable.id, affiliateId));
  if (!aff) {
    res.status(404).json({ error: "Affiliate account not found." }); return { aff: null };
  }
  if (aff.status !== "approved") {
    res.status(403).json({ error: "Your affiliate account is not yet approved.", status: aff.status });
    return { aff: null };
  }
  return { aff };
}

// ── Public: track a referral click ───────────────────────────────────────────
publicAffiliatesRouter.post("/affiliate/track-click", async (req, res): Promise<void> => {
  const { referralCode } = req.body;
  if (!referralCode) { res.status(400).json({ error: "referralCode required" }); return; }
  const [aff] = await db.select({ id: affiliatesTable.id }).from(affiliatesTable)
    .where(and(eq(affiliatesTable.referralCode, referralCode), eq(affiliatesTable.status, "approved")));
  if (!aff) { res.status(404).json({ error: "Invalid referral code" }); return; }
  await db.insert(referralClicksTable).values({
    affiliateId: aff.id,
    referralCode,
    ipAddress: (req.headers["x-forwarded-for"] as string)?.split(",")[0]?.trim() ?? req.ip ?? null,
    userAgent: req.headers["user-agent"] ?? null,
  });
  await db.update(affiliatesTable)
    .set({ totalReferrals: sql`${affiliatesTable.totalReferrals} + 1`, updatedAt: new Date() })
    .where(eq(affiliatesTable.id, aff.id));
  res.json({ ok: true });
});

// ── Public: affiliate self-registration ──────────────────────────────────────
publicAffiliatesRouter.post("/affiliate/register", async (req, res): Promise<void> => {
  const { name, email, phone, cnic, paymentMethod, paymentDetails, photoUrl } = req.body;
  if (!name || !email) { res.status(400).json({ error: "name and email are required" }); return; }
  if (!phone) { res.status(400).json({ error: "phone is required" }); return; }
  if (!cnic) { res.status(400).json({ error: "cnic is required" }); return; }
  if (!paymentMethod) { res.status(400).json({ error: "payment method is required" }); return; }
  if (!paymentDetails) { res.status(400).json({ error: "payment details are required" }); return; }
  const existing = await db.select({ id: affiliatesTable.id }).from(affiliatesTable)
    .where(eq(affiliatesTable.email, email.toLowerCase().trim()));
  if (existing.length > 0) { res.status(409).json({ error: "Email already registered as affiliate" }); return; }
  let code = genCode(name);
  for (let i = 0; i < 5; i++) {
    const clash = await db.select({ id: affiliatesTable.id }).from(affiliatesTable)
      .where(eq(affiliatesTable.referralCode, code));
    if (clash.length === 0) break;
    code = genCode(name);
  }
  const [aff] = await db.insert(affiliatesTable).values({
    name: name.trim(), email: email.toLowerCase().trim(),
    phone: phone ?? null, cnic: cnic ?? null,
    referralCode: code,
    paymentMethod: paymentMethod ?? null,
    paymentDetails: paymentDetails ? JSON.stringify(paymentDetails) : null,
    photoUrl: photoUrl ?? null,
    status: "pending",
  }).returning();
  res.json({ id: aff.id, referralCode: aff.referralCode, status: aff.status });
});

// ── Public: affiliate login (returns JWT for self-service portal) ─────────────
publicAffiliatesRouter.post("/affiliate/auth/login", async (req, res): Promise<void> => {
  const { email, password } = req.body;
  if (!email || !password) { res.status(400).json({ error: "email and password required" }); return; }
  const [aff] = await db.select().from(affiliatesTable)
    .where(eq(affiliatesTable.email, email.toLowerCase().trim()));
  if (!aff) { res.status(401).json({ error: "Invalid email or password" }); return; }
  if (!aff.passwordHash) {
    // No custom password set — use default password
    if (password !== "EdvixPro@2024") {
      res.status(401).json({ error: "Invalid email or password" }); return;
    }
  } else {
    const ok = await bcrypt.compare(password, aff.passwordHash);
    if (!ok) { res.status(401).json({ error: "Invalid email or password" }); return; }
  }
  const token = jwt.sign(
    { type: "affiliate", affiliateId: aff.id, email: aff.email } as AffiliateJWTPayload,
    JWT_SECRET,
    { expiresIn: "30d" },
  );
  res.json({
    token,
    affiliate: { id: aff.id, name: aff.name, email: aff.email, status: aff.status },
  });
});

// ── Dashboard stats ───────────────────────────────────────────────────────────
router.get("/affiliates/dashboard", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const [affs, comms, pays] = await Promise.all([
    db.select().from(affiliatesTable).orderBy(desc(affiliatesTable.createdAt)),
    db.select().from(commissionsTable).orderBy(desc(commissionsTable.createdAt)),
    db.select().from(affiliatePayoutsTable).orderBy(desc(affiliatePayoutsTable.requestedAt)),
  ]);
  const total      = affs.length;
  const active     = affs.filter((a) => a.status === "approved").length;
  const pending    = affs.filter((a) => a.status === "pending").length;
  const totalEarnings  = comms.filter((c) => c.status === "paid").reduce((s, c) => s + c.amount, 0);
  const pendingComms   = comms.filter((c) => c.status === "pending").reduce((s, c) => s + c.amount, 0);
  const pendingPayouts = pays.filter((p) => p.status === "requested" || p.status === "processing").reduce((s, p) => s + p.amount, 0);
  const paidOut    = pays.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const convRate   = total > 0 ? Math.round((affs.reduce((s, a) => s + a.totalConversions, 0) / Math.max(1, affs.reduce((s, a) => s + a.totalReferrals, 0))) * 100) : 0;

  const topAffs = [...affs]
    .filter((a) => a.status === "approved")
    .sort((a, b) => b.totalEarnings - a.totalEarnings)
    .slice(0, 5)
    .map((a) => ({ id: a.id, name: a.name, level: a.level, referrals: a.totalReferrals, conversions: a.totalConversions, earnings: a.totalEarnings }));

  const recentComms = comms.slice(0, 8).map((c) => {
    const aff = affs.find((a) => a.id === c.affiliateId);
    return { ...c, affiliateName: aff?.name ?? "—" };
  });

  res.json({ total, active, pending, totalEarnings, pendingComms, pendingPayouts, paidOut, convRate, topAffs, recentComms });
});

// ── Reports ───────────────────────────────────────────────────────────────────
router.get("/affiliates/reports", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const [affs, comms, pays, clicks] = await Promise.all([
    db.select().from(affiliatesTable),
    db.select().from(commissionsTable).orderBy(desc(commissionsTable.createdAt)),
    db.select().from(affiliatePayoutsTable),
    db.select().from(referralClicksTable).orderBy(desc(referralClicksTable.createdAt)),
  ]);
  const now = new Date();
  const monthly = Array.from({ length: 6 }, (_, i) => {
    const d  = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const m  = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const mLabel = d.toLocaleString("en", { month: "short", year: "2-digit" });
    const earned = comms.filter((c) => c.status === "paid" && c.createdAt.toISOString().startsWith(m)).reduce((s, c) => s + c.amount, 0);
    const newAffs = affs.filter((a) => a.createdAt.toISOString().startsWith(m)).length;
    const clks = clicks.filter((c) => c.createdAt.toISOString().startsWith(m)).length;
    return { month: mLabel, earned: Math.round(earned), newAffiliates: newAffs, clicks: clks };
  });
  const levelDist = [
    { name: "Bronze",   count: affs.filter((a) => a.level === "bronze").length },
    { name: "Silver",   count: affs.filter((a) => a.level === "silver").length },
    { name: "Gold",     count: affs.filter((a) => a.level === "gold").length },
    { name: "Platinum", count: affs.filter((a) => a.level === "platinum").length },
  ];
  const typeBreakdown = ["subscription", "admission", "fee"].map((t) => ({
    type: t,
    count: comms.filter((c) => c.referenceType === t).length,
    total: comms.filter((c) => c.referenceType === t).reduce((s, c) => s + c.amount, 0),
  }));
  const topByConversions = [...affs]
    .filter((a) => a.status === "approved")
    .sort((a, b) => b.totalConversions - a.totalConversions)
    .slice(0, 10)
    .map((a) => ({ name: a.name, level: a.level, conversions: a.totalConversions, earnings: a.totalEarnings }));
  res.json({ monthly, levelDist, typeBreakdown, topByConversions });
});

// ── Affiliates CRUD ───────────────────────────────────────────────────────────
router.get("/affiliates", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const affs = await db.select().from(affiliatesTable).orderBy(desc(affiliatesTable.createdAt));
  res.json(affs);
});

// ── Leads (PO view — all affiliates) — must be BEFORE /:id ──────────────────
router.get("/affiliates/leads", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const [leads, affs] = await Promise.all([
    db.select().from(affiliateLeadsTable).orderBy(desc(affiliateLeadsTable.createdAt)),
    db.select({ id: affiliatesTable.id, name: affiliatesTable.name, referralCode: affiliatesTable.referralCode }).from(affiliatesTable),
  ]);
  const affMap: Record<string, { name: string; referralCode: string }> = {};
  for (const a of affs) affMap[a.id] = { name: a.name, referralCode: a.referralCode };
  res.json(leads.map((l) => ({ ...l, affiliateName: affMap[l.affiliateId]?.name ?? "—", referralCode: affMap[l.affiliateId]?.referralCode ?? "—" })));
});

router.put("/affiliates/leads/:leadId/status", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const { status, schoolId } = req.body;
  if (!status) { res.status(400).json({ error: "status required" }); return; }
  const updates: Record<string, unknown> = { status, updatedAt: new Date() };
  if (schoolId) updates.schoolId = schoolId;
  const [updated] = await db.update(affiliateLeadsTable)
    .set(updates as any)
    .where(eq(affiliateLeadsTable.id, req.params.leadId))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.get("/affiliates/:id", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const [aff] = await db.select().from(affiliatesTable).where(eq(affiliatesTable.id, req.params.id));
  if (!aff) { res.status(404).json({ error: "Not found" }); return; }
  const [clicks, comms, pays] = await Promise.all([
    db.select().from(referralClicksTable).where(eq(referralClicksTable.affiliateId, aff.id)).orderBy(desc(referralClicksTable.createdAt)),
    db.select().from(commissionsTable).where(eq(commissionsTable.affiliateId, aff.id)).orderBy(desc(commissionsTable.createdAt)),
    db.select().from(affiliatePayoutsTable).where(eq(affiliatePayoutsTable.affiliateId, aff.id)).orderBy(desc(affiliatePayoutsTable.requestedAt)),
  ]);
  res.json({ ...aff, clicks, commissions: comms, payouts: pays });
});

router.post("/affiliates", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const { name, email, phone, cnic, paymentMethod, paymentDetails, notes } = req.body;
  if (!name || !email) { res.status(400).json({ error: "name and email required" }); return; }
  const cleanEmail = email.toLowerCase().trim();

  const existing = await db.select({ id: affiliatesTable.id }).from(affiliatesTable)
    .where(eq(affiliatesTable.email, cleanEmail));
  if (existing.length > 0) {
    res.status(409).json({ error: "An affiliate with this email already exists" }); return;
  }

  let code = genCode(name);
  for (let i = 0; i < 5; i++) {
    const clash = await db.select({ id: affiliatesTable.id }).from(affiliatesTable).where(eq(affiliatesTable.referralCode, code));
    if (clash.length === 0) break;
    code = genCode(name);
  }

  const passwordHash = await hashDefaultPassword();

  const [aff] = await db.insert(affiliatesTable).values({
    name: name.trim(), email: cleanEmail,
    phone: phone ?? null, cnic: cnic ?? null,
    referralCode: code,
    paymentMethod: paymentMethod ?? null,
    paymentDetails: paymentDetails ?? null,
    status: "approved",
    passwordHash,
    notes: notes ?? null,
  }).returning();

  res.json(aff);
});

router.put("/affiliates/:id", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const { name, email, phone, cnic, paymentMethod, paymentDetails, notes, status } = req.body;

  const current = await db.select({ status: affiliatesTable.status, passwordHash: affiliatesTable.passwordHash })
    .from(affiliatesTable).where(eq(affiliatesTable.id, req.params.id));
  if (!current[0]) { res.status(404).json({ error: "Not found" }); return; }

  const updates: Record<string, unknown> = {
    name, email, phone, cnic, paymentMethod, paymentDetails, notes, status, updatedAt: new Date(),
  };

  // If being approved for the first time and has no password, set default password
  if (status === "approved" && !current[0].passwordHash) {
    updates.passwordHash = await hashDefaultPassword();
  }

  const [aff] = await db.update(affiliatesTable)
    .set(updates as any)
    .where(eq(affiliatesTable.id, req.params.id))
    .returning();
  if (!aff) { res.status(404).json({ error: "Not found" }); return; }
  res.json(aff);
});

router.put("/affiliates/:id/status", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const { status, notes } = req.body;
  if (!["approved", "rejected", "pending", "suspended"].includes(status)) {
    res.status(400).json({ error: "Invalid status" }); return;
  }

  const current = await db.select({ passwordHash: affiliatesTable.passwordHash })
    .from(affiliatesTable).where(eq(affiliatesTable.id, req.params.id));
  if (!current[0]) { res.status(404).json({ error: "Not found" }); return; }

  const updates: Record<string, unknown> = { status, notes: notes ?? null, updatedAt: new Date() };

  // Set default password when approving a self-registered affiliate who has no password
  if (status === "approved" && !current[0].passwordHash) {
    updates.passwordHash = await hashDefaultPassword();
  }

  const [aff] = await db.update(affiliatesTable)
    .set(updates as any)
    .where(eq(affiliatesTable.id, req.params.id))
    .returning();
  if (!aff) { res.status(404).json({ error: "Not found" }); return; }
  res.json(aff);
});

router.delete("/affiliates/:id", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  await db.delete(affiliatesTable).where(eq(affiliatesTable.id, req.params.id));
  res.json({ ok: true });
});

// ── Commissions ───────────────────────────────────────────────────────────────
router.get("/commissions", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const [comms, affs] = await Promise.all([
    db.select().from(commissionsTable).orderBy(desc(commissionsTable.createdAt)),
    db.select({ id: affiliatesTable.id, name: affiliatesTable.name }).from(affiliatesTable),
  ]);
  const affMap: Record<string, string> = {};
  for (const a of affs) affMap[a.id] = a.name;
  res.json(comms.map((c) => ({ ...c, affiliateName: affMap[c.affiliateId] ?? "—" })));
});

router.post("/commissions", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const { affiliateId, referenceType, referenceId, referenceLabel, amount, commissionType, rate, notes } = req.body;
  if (!affiliateId || !referenceType || amount == null) {
    res.status(400).json({ error: "affiliateId, referenceType, amount required" }); return;
  }
  const [comm] = await db.insert(commissionsTable).values({
    affiliateId, referenceType, referenceId: referenceId ?? null,
    referenceLabel: referenceLabel ?? null, amount: Number(amount),
    commissionType: commissionType ?? "fixed", rate: rate ? Number(rate) : null,
    notes: notes ?? null,
  }).returning();
  await recalcAffiliate(affiliateId);
  res.json(comm);
});

router.put("/commissions/:id/status", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const { status, notes } = req.body;
  if (!["pending", "approved", "paid"].includes(status)) {
    res.status(400).json({ error: "Invalid status" }); return;
  }
  const [comm] = await db.update(commissionsTable)
    .set({ status, notes: notes ?? undefined })
    .where(eq(commissionsTable.id, req.params.id))
    .returning();
  if (!comm) { res.status(404).json({ error: "Not found" }); return; }
  await recalcAffiliate(comm.affiliateId);
  res.json(comm);
});

router.delete("/commissions/:id", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const [comm] = await db.delete(commissionsTable)
    .where(eq(commissionsTable.id, req.params.id))
    .returning();
  if (!comm) { res.status(404).json({ error: "Not found" }); return; }
  await recalcAffiliate(comm.affiliateId);
  res.json({ ok: true });
});

// ── Payouts ───────────────────────────────────────────────────────────────────
router.get("/affiliate-payouts", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const [pays, affs] = await Promise.all([
    db.select().from(affiliatePayoutsTable).orderBy(desc(affiliatePayoutsTable.requestedAt)),
    db.select({ id: affiliatesTable.id, name: affiliatesTable.name }).from(affiliatesTable),
  ]);
  const affMap: Record<string, string> = {};
  for (const a of affs) affMap[a.id] = a.name;
  res.json(pays.map((p) => ({ ...p, affiliateName: affMap[p.affiliateId] ?? "—" })));
});

router.post("/affiliate-payouts", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const { affiliateId, amount, method, accountDetails, notes } = req.body;
  if (!affiliateId || amount == null) {
    res.status(400).json({ error: "affiliateId and amount required" }); return;
  }
  const [payout] = await db.insert(affiliatePayoutsTable).values({
    affiliateId, amount: Number(amount),
    method: method ?? null, accountDetails: accountDetails ?? null,
    notes: notes ?? null, status: "requested",
  }).returning();
  await recalcAffiliate(affiliateId);
  res.json(payout);
});

router.put("/affiliate-payouts/:id/status", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const { status, notes } = req.body;
  if (!["requested", "processing", "paid", "rejected"].includes(status)) {
    res.status(400).json({ error: "Invalid status" }); return;
  }
  const [payout] = await db.update(affiliatePayoutsTable)
    .set({ status, notes: notes ?? undefined, processedAt: ["paid", "rejected"].includes(status) ? new Date() : undefined })
    .where(eq(affiliatePayoutsTable.id, req.params.id))
    .returning();
  if (!payout) { res.status(404).json({ error: "Not found" }); return; }
  await recalcAffiliate(payout.affiliateId);
  res.json(payout);
});

// ── Commission Rules ──────────────────────────────────────────────────────────
router.get("/commission-rules", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const rules = await db.select().from(commissionRulesTable).orderBy(commissionRulesTable.type);
  res.json(rules);
});

router.post("/commission-rules", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const { type, commissionType, amount, description } = req.body;
  if (!type || amount == null) { res.status(400).json({ error: "type and amount required" }); return; }
  const [rule] = await db.insert(commissionRulesTable).values({
    type, commissionType: commissionType ?? "fixed", amount: Number(amount),
    description: description ?? null,
  }).returning();
  res.json(rule);
});

router.put("/commission-rules/:id", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  const { type, commissionType, amount, isActive, description } = req.body;
  const [rule] = await db.update(commissionRulesTable)
    .set({ type, commissionType, amount: amount != null ? Number(amount) : undefined, isActive, description })
    .where(eq(commissionRulesTable.id, req.params.id))
    .returning();
  if (!rule) { res.status(404).json({ error: "Not found" }); return; }
  res.json(rule);
});

router.delete("/commission-rules/:id", async (req, res): Promise<void> => {
  if (!isPO(req, res)) return;
  await db.delete(commissionRulesTable).where(eq(commissionRulesTable.id, req.params.id));
  res.json({ ok: true });
});

// ── Affiliate self-service routes (use requireAffiliateJWT via affiliateSelfRouter) ──

affiliateSelfRouter.get("/affiliate/me", async (req, res): Promise<void> => {
  const { aff } = await getAffBySelf(req, res);
  if (!aff) return;
  res.json(aff);
});

affiliateSelfRouter.put("/affiliate/me", async (req, res): Promise<void> => {
  const { aff } = await getAffBySelf(req, res);
  if (!aff) return;
  const { name, phone, cnic, paymentMethod, paymentDetails, photoUrl } = req.body;
  const [updated] = await db.update(affiliatesTable).set({
    name: name ?? aff.name,
    phone: phone !== undefined ? phone : aff.phone,
    cnic: cnic !== undefined ? cnic : aff.cnic,
    paymentMethod: paymentMethod !== undefined ? paymentMethod : aff.paymentMethod,
    paymentDetails: paymentDetails !== undefined ? paymentDetails : aff.paymentDetails,
    photoUrl: photoUrl !== undefined ? photoUrl : aff.photoUrl,
    updatedAt: new Date(),
  }).where(eq(affiliatesTable.id, aff.id)).returning();
  res.json(updated);
});

affiliateSelfRouter.get("/affiliate/me/dashboard", async (req, res): Promise<void> => {
  const { aff } = await getAffBySelf(req, res);
  if (!aff) return;
  const [comms, pays, clicks, leads] = await Promise.all([
    db.select().from(commissionsTable).where(eq(commissionsTable.affiliateId, aff.id)).orderBy(desc(commissionsTable.createdAt)),
    db.select().from(affiliatePayoutsTable).where(eq(affiliatePayoutsTable.affiliateId, aff.id)).orderBy(desc(affiliatePayoutsTable.requestedAt)),
    db.select().from(referralClicksTable).where(eq(referralClicksTable.affiliateId, aff.id)),
    db.select().from(affiliateLeadsTable).where(eq(affiliateLeadsTable.affiliateId, aff.id)),
  ]);
  const now = new Date();
  const monthlyEarnings = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const mLabel = d.toLocaleString("en", { month: "short", year: "2-digit" });
    const amount = comms.filter((c) => c.status === "paid" && c.createdAt.toISOString().startsWith(m)).reduce((s, c) => s + c.amount, 0);
    return { month: mLabel, amount: Math.round(amount) };
  });
  res.json({
    profile: aff,
    totalEarnings: comms.filter((c) => c.status === "paid").reduce((s, c) => s + c.amount, 0),
    pendingCommissions: comms.filter((c) => c.status === "pending").reduce((s, c) => s + c.amount, 0),
    paidCommissions: comms.filter((c) => c.status === "paid").reduce((s, c) => s + c.amount, 0),
    pendingPayouts: pays.filter((p) => ["requested", "processing"].includes(p.status)).reduce((s, p) => s + p.amount, 0),
    totalWithdrawn: pays.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount, 0),
    totalLeads: leads.length,
    convertedLeads: leads.filter((l) => l.status.toLowerCase() === "converted").length,
    linkClicks: clicks.length,
    monthlyEarnings,
    recentCommissions: comms.slice(0, 10),
  });
});

affiliateSelfRouter.get("/affiliate/me/commissions", async (req, res): Promise<void> => {
  const { aff } = await getAffBySelf(req, res);
  if (!aff) return;
  const comms = await db.select().from(commissionsTable).where(eq(commissionsTable.affiliateId, aff.id)).orderBy(desc(commissionsTable.createdAt));
  res.json(comms);
});

affiliateSelfRouter.get("/affiliate/me/payouts", async (req, res): Promise<void> => {
  const { aff } = await getAffBySelf(req, res);
  if (!aff) return;
  const pays = await db.select().from(affiliatePayoutsTable).where(eq(affiliatePayoutsTable.affiliateId, aff.id)).orderBy(desc(affiliatePayoutsTable.requestedAt));
  res.json(pays);
});

affiliateSelfRouter.post("/affiliate/me/payouts", async (req, res): Promise<void> => {
  const { aff } = await getAffBySelf(req, res);
  if (!aff) return;
  const { amount, method, accountDetails, notes } = req.body;
  if (!amount || Number(amount) <= 0) { res.status(400).json({ error: "amount required" }); return; }
  if (Number(amount) > aff.totalEarnings - aff.pendingPayouts) {
    res.status(400).json({ error: "Requested amount exceeds available balance" }); return;
  }
  const [payout] = await db.insert(affiliatePayoutsTable).values({
    affiliateId: aff.id, amount: Number(amount),
    method: method ?? aff.paymentMethod ?? null,
    accountDetails: accountDetails ?? aff.paymentDetails ?? null,
    notes: notes ?? null, status: "requested",
  }).returning();
  await recalcAffiliate(aff.id);
  res.status(201).json(payout);
});

affiliateSelfRouter.get("/affiliate/me/leads", async (req, res): Promise<void> => {
  const { aff } = await getAffBySelf(req, res);
  if (!aff) return;
  const leads = await db.select().from(affiliateLeadsTable).where(eq(affiliateLeadsTable.affiliateId, aff.id)).orderBy(desc(affiliateLeadsTable.createdAt));
  res.json(leads);
});

affiliateSelfRouter.post("/affiliate/me/leads", async (req, res): Promise<void> => {
  const { aff } = await getAffBySelf(req, res);
  if (!aff) return;
  const { schoolName, contactPerson, phone, email, city, notes, status } = req.body;
  if (!schoolName) { res.status(400).json({ error: "schoolName required" }); return; }
  const [lead] = await db.insert(affiliateLeadsTable).values({
    affiliateId: aff.id, schoolName, contactPerson: contactPerson ?? null,
    phone: phone ?? null, email: email ?? null, city: city ?? null,
    notes: notes ?? null, status: status ?? "New",
  }).returning();
  res.status(201).json(lead);
});

affiliateSelfRouter.put("/affiliate/me/leads/:leadId", async (req, res): Promise<void> => {
  const { aff } = await getAffBySelf(req, res);
  if (!aff) return;
  const [existing] = await db.select().from(affiliateLeadsTable)
    .where(and(eq(affiliateLeadsTable.id, req.params.leadId), eq(affiliateLeadsTable.affiliateId, aff.id)));
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  const b = req.body;
  const [updated] = await db.update(affiliateLeadsTable).set({
    schoolName: b.schoolName ?? existing.schoolName,
    contactPerson: b.contactPerson !== undefined ? b.contactPerson : existing.contactPerson,
    phone: b.phone !== undefined ? b.phone : existing.phone,
    email: b.email !== undefined ? b.email : existing.email,
    city: b.city !== undefined ? b.city : existing.city,
    notes: b.notes !== undefined ? b.notes : existing.notes,
    status: b.status ?? existing.status,
    updatedAt: new Date(),
  }).where(eq(affiliateLeadsTable.id, req.params.leadId)).returning();
  res.json(updated);
});

affiliateSelfRouter.delete("/affiliate/me/leads/:leadId", async (req, res): Promise<void> => {
  const { aff } = await getAffBySelf(req, res);
  if (!aff) return;
  const [existing] = await db.select().from(affiliateLeadsTable)
    .where(and(eq(affiliateLeadsTable.id, req.params.leadId), eq(affiliateLeadsTable.affiliateId, aff.id)));
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  await db.delete(affiliateLeadsTable).where(eq(affiliateLeadsTable.id, req.params.leadId));
  res.status(204).send();
});

// ── Recalc helper ─────────────────────────────────────────────────────────────
async function recalcAffiliate(affiliateId: string): Promise<void> {
  const [comms, pays] = await Promise.all([
    db.select().from(commissionsTable).where(eq(commissionsTable.affiliateId, affiliateId)),
    db.select().from(affiliatePayoutsTable).where(eq(affiliatePayoutsTable.affiliateId, affiliateId)),
  ]);
  const totalEarnings  = comms.filter((c) => c.status === "paid").reduce((s, c) => s + c.amount, 0);
  const pendingPayouts = pays.filter((p) => ["requested", "processing"].includes(p.status)).reduce((s, p) => s + p.amount, 0);
  const totalConversions = comms.length;
  const level = levelFromStats(
    (await db.select({ r: affiliatesTable.totalReferrals }).from(affiliatesTable).where(eq(affiliatesTable.id, affiliateId)))[0]?.r ?? 0,
    totalEarnings,
  );
  await db.update(affiliatesTable)
    .set({ totalEarnings, pendingPayouts, totalConversions, level, updatedAt: new Date() })
    .where(eq(affiliatesTable.id, affiliateId));
}

export default router;
