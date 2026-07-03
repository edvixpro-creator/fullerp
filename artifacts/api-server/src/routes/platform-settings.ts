import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { getCtx } from "../lib/auth";

async function getSettings(): Promise<Record<string, string>> {
  const result = await db.execute(sql`SELECT key, value FROM platform_settings`);
  const settings: Record<string, string> = {};
  for (const row of result.rows as { key: string; value: string }[]) {
    settings[row.key] = row.value;
  }
  return settings;
}

const publicRouter: IRouter = Router();

publicRouter.get("/platform/settings", async (_req, res): Promise<void> => {
  res.json(await getSettings());
});

const router: IRouter = Router();

router.put("/platform/settings", async (req, res): Promise<void> => {
  const ctx = getCtx(req);
  if (!ctx?.user?.isPlatformOwner) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const updates = req.body as Record<string, string | number>;
  for (const [key, value] of Object.entries(updates)) {
    await db.execute(sql`
      INSERT INTO platform_settings (key, value, updated_at)
      VALUES (${key}, ${String(value)}, NOW())
      ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
    `);
  }
  res.json({ ok: true });
});

export { publicRouter as publicPlatformSettingsRouter };
export default router;
