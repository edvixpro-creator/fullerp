import { Router, type IRouter } from "express";
import { db, schoolsTable, membershipsTable, affiliatesTable, affiliateLeadsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { getCtx, slugify } from "../lib/auth";

const publicRouter: IRouter = Router();

publicRouter.post("/trial-requests", async (req, res): Promise<void> => {
  const { schoolName, contactPerson, email, phone, city, planName, referralCode } = req.body;
  if (!schoolName || !contactPerson || !email || !phone) {
    res.status(400).json({ error: "Missing required fields: schoolName, contactPerson, email, phone" });
    return;
  }
  try {
    await db.execute(sql`
      INSERT INTO trial_requests (school_name, contact_person, email, phone, city, plan_name, referral_code)
      VALUES (${schoolName}, ${contactPerson}, ${email}, ${phone}, ${city ?? null}, ${planName ?? null}, ${referralCode ? referralCode.trim().toUpperCase() : null})
    `);
    res.json({ ok: true });
  } catch (err: any) {
    process.stderr.write(`[TRIAL REQUEST ERROR] ${err?.message}\n`);
    // If referral_code column missing, retry without it
    if (err?.message?.includes("referral_code")) {
      try {
        await db.execute(sql`
          INSERT INTO trial_requests (school_name, contact_person, email, phone, city, plan_name)
          VALUES (${schoolName}, ${contactPerson}, ${email}, ${phone}, ${city ?? null}, ${planName ?? null})
        `);
        res.json({ ok: true });
        return;
      } catch (err2: any) {
        process.stderr.write(`[TRIAL REQUEST ERROR v2] ${err2?.message}\n`);
      }
    }
    res.status(500).json({ error: err?.message ?? "Failed to submit trial request" });
  }
});

const router: IRouter = Router();

router.get("/trial-requests", async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.user?.isPlatformOwner) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const result = await db.execute(sql`
    SELECT * FROM trial_requests ORDER BY created_at DESC
  `);
  res.json(result.rows);
});

router.patch("/trial-requests/:id", async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.user?.isPlatformOwner) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const { id } = req.params;
  const { status, notes } = req.body as { status: string; notes?: string };

  if (status === "approved") {
    const result = await db.execute(sql`
      SELECT * FROM trial_requests WHERE id = ${id} LIMIT 1
    `);
    const tr = result.rows[0] as Record<string, string> | undefined;

    // Only provision once: skip if this request was already approved, so a
    // repeated approval call can't create duplicate schools / affiliate leads.
    if (tr && tr.status !== "approved") {
      let slug = slugify(tr.school_name);
      const existing = await db
        .select({ slug: schoolsTable.slug })
        .from(schoolsTable)
        .where(eq(schoolsTable.slug, slug));
      if (existing.length > 0) slug = `${slug}-${Date.now().toString(36)}`;

      // Read platform trial days setting to set explicit trialEndsAt
      let trialDays = 30;
      try {
        const settingsResult = await db.execute(sql`SELECT value FROM platform_settings WHERE key = 'free_trial_days' LIMIT 1`);
        const row = settingsResult.rows[0] as { value?: string } | undefined;
        if (row?.value) trialDays = Math.max(1, parseInt(row.value, 10) || 30);
      } catch {}
      const trialEndsAt = new Date();
      trialEndsAt.setDate(trialEndsAt.getDate() + trialDays);

      const [school] = await db
        .insert(schoolsTable)
        .values({
          name: tr.school_name,
          slug,
          phone: tr.phone ?? null,
          email: tr.email ?? null,
          adminEmail: tr.email.toLowerCase(),
          subscriptionStatus: "trial",
          trialEndsAt,
        })
        .returning();

      await db.insert(membershipsTable).values({
        schoolId: school.id,
        email: tr.email.toLowerCase(),
        role: "school_admin",
        status: "active",
      });

      // If a valid affiliate referral code was used on the trial form, record
      // this approved school as a converted lead for that affiliate so it
      // shows up in their leads list in the affiliate portal.
      const refCode = tr.referral_code?.trim().toUpperCase();
      if (refCode) {
        try {
          const [aff] = await db
            .select()
            .from(affiliatesTable)
            .where(eq(affiliatesTable.referralCode, refCode));
          if (aff) {
            const existingLead = await db
              .select({ id: affiliateLeadsTable.id })
              .from(affiliateLeadsTable)
              .where(
                and(
                  eq(affiliateLeadsTable.affiliateId, aff.id),
                  eq(affiliateLeadsTable.schoolId, school.id),
                ),
              );
            if (existingLead.length === 0) {
              await db.insert(affiliateLeadsTable).values({
                affiliateId: aff.id,
                schoolName: tr.school_name,
                contactPerson: tr.contact_person ?? null,
                phone: tr.phone ?? null,
                email: tr.email ?? null,
                city: tr.city ?? null,
                notes: tr.plan_name ? `Trial plan: ${tr.plan_name}` : null,
                status: "converted",
                schoolId: school.id,
              });
            }
          }
        } catch (err) {
          console.error("[trial-requests] failed to create affiliate lead", err);
        }
      }
    }
  }

  await db.execute(sql`
    UPDATE trial_requests
    SET status = ${status}, notes = ${notes ?? null}, updated_at = NOW()
    WHERE id = ${id}
  `);
  res.json({ ok: true });
});

export { publicRouter as publicTrialRequestsRouter };
export default router;
