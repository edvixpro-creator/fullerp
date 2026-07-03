import express, { type Express } from "express";
import compression from "compression";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import router from "./routes";
import { handleStripeWebhook } from "./lib/stripe";
import { logger } from "./lib/logger";
import { createProxyMiddleware } from "http-proxy-middleware";
import path from "path";
import { fileURLToPath } from "url";
import { existsSync } from "fs";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const app: Express = express();
// Disable ETags so mutated data always returns fresh 200 responses (never stale 304)
app.set("etag", false);

// ── Gzip/Brotli compression for all responses ───────────────────────────────
// Skips already-compressed content (images, video) via the threshold setting.
app.use(compression({ threshold: 1024 }));

// ── Static file paths (computed once at startup, used below and in diagnostic) ──
const _staticRoot = process.cwd();
const _appDir = process.env.STATIC_DIR ?? path.join(_staticRoot, "dist", "public");
const _landingDir = path.join(_staticRoot, "dist", "landing");
const _affiliateDir = path.join(_staticRoot, "dist", "affiliate-portal");
const _appIndex = path.join(_appDir, "index.html");
const _landingIndex = path.join(_landingDir, "index.html");
const _affiliateIndex = path.join(_affiliateDir, "index.html");

// Health check — registered before ALL middleware so the Autoscale startup
// probe always gets a 200 regardless of Clerk / DB state.
// /api and /api/healthz are the Replit deployment health-check paths.
// /healthz covers the prefix-stripped variant from a reverse proxy.
app.get(["/api", "/api/", "/api/healthz", "/healthz"], (_req, res) => {
  res.json({ status: "ok" });
});

// Path diagnostic — registered before API router so it's never swallowed
app.get(["/api/diag", "/diag"], (_req, res) => {
  res.json({
    cwd: _staticRoot,
    appDir: _appDir,
    landingDir: _landingDir,
    affiliateDir: _affiliateDir,
    appIndexExists: existsSync(_appIndex),
    landingIndexExists: existsSync(_landingIndex),
    affiliateIndexExists: existsSync(_affiliateIndex),
    nodeEnv: process.env.NODE_ENV,
  });
});

// Diagnostic endpoint — shows real DB error details (no auth required)
app.get(["/api/db-test", "/db-test"], async (_req, res) => {
  const dbUrl = process.env.DATABASE_URL ?? "(not set)";
  const urlHidden = dbUrl.replace(/:\/\/[^@]+@/, "://***@");
  const info: Record<string, unknown> = {
    nodeVersion: process.version,
    databaseUrlPreview: urlHidden,
    fetchAvailable: typeof globalThis.fetch === "function",
  };
  try {
    const result = await db.execute(sql`SELECT 1 AS test`);
    info.dbStatus = "OK";
    info.rows = (result as any).rows ?? result;
  } catch (err: any) {
    info.dbStatus = "ERROR";
    info.errorMessage = err?.message ?? String(err);
    info.causeMessage = (err?.cause as any)?.message ?? null;
    info.causeName = (err?.cause as any)?.name ?? null;
    info.causeCode = (err?.cause as any)?.code ?? null;
    info.errorName = err?.name ?? null;
    // Try a raw fetch to the neon HTTP endpoint to check reachability
    try {
      const parsed = new URL(dbUrl.replace(/^postgresql/, "https").replace(/^postgres/, "https"));
      const httpUrl = `https://${parsed.hostname}/sql/v1`;
      const fetchRes = await (globalThis.fetch as typeof fetch)(httpUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Basic ${Buffer.from(`${parsed.username}:${parsed.password}`).toString("base64")}` },
        body: JSON.stringify({ query: "SELECT 1" }),
      });
      info.neonHttpStatus = fetchRes.status;
      info.neonHttpBody = await fetchRes.text().catch(() => null);
    } catch (fe: any) {
      info.neonHttpFetchError = fe?.message ?? String(fe);
      info.neonHttpFetchCode = fe?.code ?? null;
    }
  }
  res.json(info);
});

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

app.use(cors({ credentials: true, origin: true }));

app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  handleStripeWebhook,
);

app.use(cookieParser());
app.use(express.json({ limit: "8mb" }));
app.use(express.urlencoded({ extended: true, limit: "8mb" }));

app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
    proxyUrl: process.env.CLERK_PROXY_URL,
  })),
);

app.use("/api", router);

if (process.env.NODE_ENV !== "production") {
  const vitePort = process.env.VITE_PORT ?? "23607";
  app.use(
    createProxyMiddleware({
      target: `http://localhost:${vitePort}`,
      changeOrigin: true,
      ws: true,
    }),
  );
} else {
  const hasLanding = existsSync(_landingIndex);
  const hasApp = existsSync(_appIndex);

  const hasAffiliate = existsSync(_affiliateIndex);

  // Static asset options:
  //  - Versioned assets (JS/CSS with content hash in filename): 1 year cache
  //  - Everything else (HTML, config): no-cache so browsers always revalidate
  const assetOptions: Parameters<typeof express.static>[1] = {
    setHeaders(res, filePath) {
      const isVersionedAsset = /\.[a-f0-9]{8,}\.(js|css|woff2?|ttf|eot|svg|png|jpg|webp)$/i.test(filePath);
      if (isVersionedAsset) {
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      } else {
        res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      }
    },
  };

  // Affiliate portal — must be registered before the catch-all landing fallback
  if (hasAffiliate) {
    app.use("/affiliate-portal", express.static(_affiliateDir, assetOptions));
    app.use("/affiliate-portal", (_req, res) => {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(_affiliateIndex);
    });
  }

  if (hasLanding) {
    app.use("/app", express.static(_appDir, assetOptions));
    app.use(express.static(_landingDir, assetOptions));
    app.use("/app", (_req, res) => {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(_appIndex);
    });
    app.use((_req, res) => {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(_landingIndex);
    });
  } else if (hasApp) {
    app.use(express.static(_appDir, assetOptions));
    app.use((_req, res) => {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(_appIndex);
    });
  } else {
    app.use((_req, res) => {
      res.status(404).send("No static files found. cwd=" + _staticRoot);
    });
  }
}

export default app;
