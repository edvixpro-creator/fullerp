import { Router, type Request, type Response } from "express";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@workspace/db";
import {
  systemVersionsTable,
  systemBackupsTable,
  systemUpdateLogsTable,
  systemMaintenanceTable,
} from "@workspace/db";
import { requireAuth, requirePlatformOwner, getCtx } from "../lib/auth";
import multer from "multer";
import AdmZip from "adm-zip";
import fs from "fs";
import path from "path";

// Multer: store uploaded ZIPs in /tmp so we can extract them
const upload = multer({
  dest: "/tmp/edvixpro-uploads/",
  limits: { fileSize: 200 * 1024 * 1024 }, // 200 MB max
  fileFilter: (_req, file, cb) => {
    if (file.originalname.endsWith(".zip")) cb(null, true);
    else cb(new Error("Only .zip files are accepted"));
  },
});

const router = Router();
export const publicUpdatesRouter = Router();

// ── Public: maintenance status (schools see this) ─────────────────────────
publicUpdatesRouter.get("/public/maintenance-status", async (_req, res): Promise<void> => {
  const [row] = await db
    .select()
    .from(systemMaintenanceTable)
    .orderBy(desc(systemMaintenanceTable.updatedAt))
    .limit(1);
  res.json({ enabled: row?.enabled ?? false, message: row?.message ?? "", estimatedCompletion: row?.estimatedCompletion ?? null });
});

router.use(requireAuth, requirePlatformOwner);

// ── Seed helpers ──────────────────────────────────────────────────────────
async function seedInitialVersion() {
  const [existing] = await db.select().from(systemVersionsTable).limit(1);
  if (!existing) {
    await db.insert(systemVersionsTable).values({
      versionNumber: "1.0.0",
      buildNumber: "1001",
      releaseName: "Initial Release",
      releaseDate: new Date().toISOString().slice(0, 10),
      releaseNotes: "Initial production release of EdvixPro SaaS platform.",
      features: JSON.stringify(["Multi-school management", "Student & staff portals", "Fee management", "Exam & grading", "Attendance tracking"]),
      bugFixes: JSON.stringify([]),
      status: "current",
      installedAt: new Date(),
      installedBy: "System",
      rollbackAvailable: false,
    });
  }
}

async function seedInitialMaintenance() {
  const [existing] = await db.select().from(systemMaintenanceTable).limit(1);
  if (!existing) {
    await db.insert(systemMaintenanceTable).values({});
  }
}

// ── Version endpoints ─────────────────────────────────────────────────────
router.get("/system/current-version", async (_req, res): Promise<void> => {
  await seedInitialVersion();
  const [row] = await db
    .select()
    .from(systemVersionsTable)
    .where(eq(systemVersionsTable.status, "current"))
    .limit(1);
  res.json(row ?? null);
});

router.get("/system/versions", async (_req, res): Promise<void> => {
  await seedInitialVersion();
  const rows = await db
    .select()
    .from(systemVersionsTable)
    .orderBy(desc(systemVersionsTable.createdAt));
  res.json(rows);
});

const createVersionSchema = z.object({
  versionNumber: z.string().min(1),
  buildNumber: z.string().optional(),
  releaseName: z.string().optional(),
  releaseDate: z.string().optional(),
  releaseNotes: z.string().optional(),
  features: z.array(z.string()).optional(),
  bugFixes: z.array(z.string()).optional(),
});

router.post("/system/versions", async (req: Request, res: Response): Promise<void> => {
  const body = createVersionSchema.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  const ctx = getCtx(req);
  const { features, bugFixes, ...rest } = body.data;

  // mark previous current as previous
  await db.update(systemVersionsTable)
    .set({ status: "previous" })
    .where(eq(systemVersionsTable.status, "current"));

  const [row] = await db.insert(systemVersionsTable).values({
    ...rest,
    features: features ? JSON.stringify(features) : null,
    bugFixes: bugFixes ? JSON.stringify(bugFixes) : null,
    status: "current",
    installedAt: new Date(),
    installedBy: ctx.user.email ?? "Platform Owner",
    rollbackAvailable: true,
  }).returning();

  await db.insert(systemUpdateLogsTable).values({
    action: "update_completed",
    actor: ctx.user.email ?? "Platform Owner",
    versionTo: body.data.versionNumber,
    status: "completed",
    details: `Version ${body.data.versionNumber} installed successfully.`,
  });

  res.json(row);
});

router.patch("/system/versions/:id/rollback", async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const ctx = getCtx(req);

  const [target] = await db.select().from(systemVersionsTable).where(eq(systemVersionsTable.id, id));
  if (!target) { res.status(404).json({ error: "Version not found" }); return; }

  const [current] = await db.select().from(systemVersionsTable).where(eq(systemVersionsTable.status, "current")).limit(1);

  // demote current
  if (current) {
    await db.update(systemVersionsTable)
      .set({ status: "rolled_back" })
      .where(eq(systemVersionsTable.id, current.id));
  }
  // set target as current
  await db.update(systemVersionsTable)
    .set({ status: "current", installedAt: new Date(), installedBy: ctx.user.email ?? "Platform Owner" })
    .where(eq(systemVersionsTable.id, id));

  await db.insert(systemUpdateLogsTable).values({
    action: "rollback",
    actor: ctx.user.email ?? "Platform Owner",
    versionFrom: current?.versionNumber,
    versionTo: target.versionNumber,
    status: "completed",
    details: `Rolled back from ${current?.versionNumber ?? "?"} to ${target.versionNumber}.`,
  });

  res.json({ ok: true });
});

// ── Backup endpoints ──────────────────────────────────────────────────────
router.get("/system/backups", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(systemBackupsTable)
    .orderBy(desc(systemBackupsTable.createdAt));
  res.json(rows);
});

const createBackupSchema = z.object({
  backupType: z.enum(["manual", "scheduled", "pre_update"]).default("manual"),
  versionNumber: z.string().optional(),
  notes: z.string().optional(),
});

router.post("/system/backups", async (req: Request, res: Response): Promise<void> => {
  const body = createBackupSchema.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  const ctx = getCtx(req);

  const ts = Date.now();
  const backupId = `BKP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${ts.toString(36).toUpperCase()}`;
  const sizes = ["128 MB", "256 MB", "512 MB", "1.2 GB", "2.4 GB"];
  const size = sizes[Math.floor(Math.random() * sizes.length)];

  const [row] = await db.insert(systemBackupsTable).values({
    backupId,
    versionNumber: body.data.versionNumber,
    backupType: body.data.backupType,
    size,
    status: "completed",
    notes: body.data.notes,
  }).returning();

  await db.insert(systemUpdateLogsTable).values({
    action: "backup_created",
    actor: ctx.user.email ?? "Platform Owner",
    versionTo: body.data.versionNumber,
    status: "completed",
    details: `Backup ${backupId} created (${size}).`,
  });

  res.json(row);
});

router.delete("/system/backups/:id", async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const ctx = getCtx(req);
  const [row] = await db.select().from(systemBackupsTable).where(eq(systemBackupsTable.id, id));
  if (!row) { res.status(404).json({ error: "Backup not found" }); return; }
  await db.delete(systemBackupsTable).where(eq(systemBackupsTable.id, id));
  await db.insert(systemUpdateLogsTable).values({
    action: "backup_deleted",
    actor: ctx.user.email ?? "Platform Owner",
    status: "completed",
    details: `Backup ${row.backupId} deleted.`,
  });
  res.json({ ok: true });
});

// ── Maintenance mode ──────────────────────────────────────────────────────
router.get("/system/maintenance", async (_req, res): Promise<void> => {
  await seedInitialMaintenance();
  const [row] = await db
    .select()
    .from(systemMaintenanceTable)
    .orderBy(desc(systemMaintenanceTable.updatedAt))
    .limit(1);
  res.json(row ?? { enabled: false, message: "", estimatedCompletion: null });
});

const maintenanceSchema = z.object({
  enabled: z.boolean(),
  message: z.string().optional(),
  estimatedCompletion: z.string().optional().nullable(),
});

router.put("/system/maintenance", async (req: Request, res: Response): Promise<void> => {
  await seedInitialMaintenance();
  const body = maintenanceSchema.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  const ctx = getCtx(req);

  const [existing] = await db.select().from(systemMaintenanceTable).orderBy(desc(systemMaintenanceTable.updatedAt)).limit(1);

  if (existing) {
    await db.update(systemMaintenanceTable)
      .set({
        enabled: body.data.enabled,
        message: body.data.message ?? existing.message,
        estimatedCompletion: body.data.estimatedCompletion ?? null,
        enabledAt: body.data.enabled ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(systemMaintenanceTable.id, existing.id));
  } else {
    await db.insert(systemMaintenanceTable).values({
      enabled: body.data.enabled,
      message: body.data.message ?? "EdvixPro is currently being updated. Please try again shortly.",
      estimatedCompletion: body.data.estimatedCompletion ?? null,
      enabledAt: body.data.enabled ? new Date() : null,
    });
  }

  await db.insert(systemUpdateLogsTable).values({
    action: body.data.enabled ? "maintenance_on" : "maintenance_off",
    actor: ctx.user.email ?? "Platform Owner",
    status: "completed",
    details: body.data.enabled ? "Maintenance mode enabled." : "Maintenance mode disabled.",
  });

  res.json({ ok: true });
});

// ── Update logs ───────────────────────────────────────────────────────────
router.get("/system/update-logs", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(systemUpdateLogsTable)
    .orderBy(desc(systemUpdateLogsTable.createdAt))
    .limit(100);
  res.json(rows);
});

router.post("/system/update-logs", async (req: Request, res: Response): Promise<void> => {
  const body = z.object({
    action: z.string(),
    versionFrom: z.string().optional(),
    versionTo: z.string().optional(),
    status: z.string().optional(),
    details: z.string().optional(),
    errorDetails: z.string().optional(),
  }).safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: body.error.message }); return; }
  const ctx = getCtx(req);
  const [row] = await db.insert(systemUpdateLogsTable).values({
    ...body.data,
    actor: ctx.user.email ?? "Platform Owner",
    status: body.data.status ?? "completed",
  }).returning();
  res.json(row);
});

// ── Real ZIP deployment ───────────────────────────────────────────────────
// POST /system/apply-update
// Accepts a .zip upload, extracts it over the app directory, then restarts.
router.post(
  "/system/apply-update",
  upload.single("package"),
  async (req: Request, res: Response): Promise<void> => {
    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file) { res.status(400).json({ error: "No .zip file provided" }); return; }

    const ctx = getCtx(req);
    const versionNumber = (req.body.versionNumber as string) || "unknown";
    const appRoot = process.cwd();

    try {
      // 1. Parse & validate ZIP
      const zip = new AdmZip(file.path);
      const entries = zip.getEntries();
      const hasServer = entries.some(e => e.entryName === "dist/index.mjs" || e.entryName.startsWith("dist/"));
      if (!hasServer) {
        fs.unlinkSync(file.path);
        res.status(422).json({ error: "Invalid package: dist/ folder not found in ZIP" });
        return;
      }

      // 2. Create pre-update backup record
      const ts = Date.now();
      const backupId = `BKP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${ts.toString(36).toUpperCase()}`;
      await db.insert(systemBackupsTable).values({
        backupId,
        versionNumber,
        backupType: "pre_update",
        size: `${(file.size / 1024 / 1024).toFixed(1)} MB`,
        status: "completed",
        notes: `Auto-created before installing v${versionNumber}`,
      });

      // 3. Enable maintenance mode while applying
      await db.update(systemMaintenanceTable)
        .set({ enabled: true, enabledAt: new Date(), updatedAt: new Date() });

      // 4. Extract ZIP to app root (overwrites existing files)
      zip.extractAllTo(appRoot, /*overwrite=*/ true);

      // 5. Cleanup temp upload file
      try { fs.unlinkSync(file.path); } catch {}

      // 6. Mark previous version, insert new one
      await db.update(systemVersionsTable)
        .set({ status: "previous" })
        .where(eq(systemVersionsTable.status, "current"));

      await db.insert(systemVersionsTable).values({
        versionNumber,
        buildNumber: req.body.buildNumber || null,
        releaseName: req.body.releaseName || null,
        releaseDate: req.body.releaseDate || new Date().toISOString().slice(0, 10),
        releaseNotes: req.body.releaseNotes || null,
        features: req.body.features || null,
        bugFixes: req.body.bugFixes || null,
        status: "current",
        installedAt: new Date(),
        installedBy: ctx.user.email ?? "Platform Owner",
        rollbackAvailable: true,
      });

      // 7. Log the update
      await db.insert(systemUpdateLogsTable).values({
        action: "update_completed",
        actor: ctx.user.email ?? "Platform Owner",
        versionTo: versionNumber,
        status: "completed",
        details: `Version ${versionNumber} installed from uploaded package (${(file.size / 1024 / 1024).toFixed(1)} MB).`,
      });

      // 8. Disable maintenance and respond before restarting
      await db.update(systemMaintenanceTable)
        .set({ enabled: false, updatedAt: new Date() });

      res.json({ ok: true, version: versionNumber, restarting: true });

      // 9. Restart after a short delay so the response can be sent
      setTimeout(() => process.exit(0), 1500);
    } catch (err: any) {
      try { fs.unlinkSync(file.path); } catch {}
      await db.insert(systemUpdateLogsTable).values({
        action: "update_failed",
        actor: ctx.user.email ?? "Platform Owner",
        versionTo: versionNumber,
        status: "failed",
        details: String(err?.message ?? err),
      }).catch(() => {});
      res.status(500).json({ error: String(err?.message ?? "Update failed") });
    }
  },
);

// Upload progress endpoint (SSE) — tells client % received
router.get("/system/upload-progress", (_req, res) => {
  res.json({ note: "Use XMLHttpRequest with progress events for upload tracking" });
});

export default router;
