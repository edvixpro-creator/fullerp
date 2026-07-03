import app from "./app";
import { logger } from "./lib/logger";
import { startScheduler } from "./lib/scheduler";
import { runStartupMigration } from "./lib/migrate";

process.on("uncaughtException", (err) => {
  process.stderr.write(`[FATAL] uncaughtException: ${err.message}\n${err.stack}\n`);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  process.stderr.write(`[FATAL] unhandledRejection: ${String(reason)}\n`);
  process.exit(1);
});

const rawPort = process.env["PORT"] ?? "3000";
const port = Number(rawPort);

process.stderr.write(`[STARTUP] Attempting to listen on PORT=${port} (NODE_ENV=${process.env.NODE_ENV})\n`);

if (Number.isNaN(port) || port <= 0) {
  process.stderr.write(`[FATAL] Invalid PORT value: "${rawPort}"\n`);
  process.exit(1);
}

// Bind to the port FIRST so the Replit deployment health-check probe
// (which fires within milliseconds of process start) always gets a 200
// from the /api health endpoint — instead of "connection refused" → 500.
// Migrations run in the background; they only affect specific API routes,
// not the health check.
app.listen(port, (err) => {
  if (err) {
    process.stderr.write(`[FATAL] Failed to listen on port ${port}: ${(err as Error).message}\n`);
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  process.stderr.write(`[STARTUP] Server listening on port ${port}\n`);
  logger.info({ port }, "Server listening");

  // Run migrations and scheduler after the port is bound.
  runStartupMigration()
    .then(() => {
      startScheduler();
    })
    .catch((err) => {
      process.stderr.write(`[WARN] Startup migration failed: ${(err as Error).message}\n`);
      // Non-fatal: server stays up, migrations may already exist.
      startScheduler();
    });
});
