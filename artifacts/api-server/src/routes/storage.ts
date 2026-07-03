import { Router, type IRouter, type Request, type Response } from "express";
import { Readable } from "stream";
import { createReadStream, createWriteStream, existsSync, mkdirSync } from "fs";
import { join } from "path";
import { randomUUID } from "crypto";
import { z } from "zod";
import { ObjectStorageService, ObjectNotFoundError } from "../lib/objectStorage";
import { ObjectPermission } from "../lib/objectAcl";

const RequestUploadUrlBody = z.object({
  name: z.string(),
  size: z.number(),
  contentType: z.string(),
});
const RequestUploadUrlResponse = z.object({
  uploadURL: z.string(),
  objectPath: z.string(),
  metadata: z.object({ name: z.string(), size: z.number(), contentType: z.string() }),
});

const router: IRouter = Router();
const objectStorageService = new ObjectStorageService();

// Local uploads directory — used when cloud object storage is not configured
const LOCAL_UPLOADS_DIR = join(process.cwd(), "uploads");

function ensureUploadsDir() {
  if (!existsSync(LOCAL_UPLOADS_DIR)) {
    mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
  }
}

/**
 * POST /storage/uploads/request-url
 *
 * Request a presigned URL for file upload.
 * Falls back to local file storage when PRIVATE_OBJECT_DIR is not configured.
 */
router.post("/storage/uploads/request-url", async (req: Request, res: Response) => {
  const parsed = RequestUploadUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing or invalid required fields" });
    return;
  }

  try {
    const { name, size, contentType } = parsed.data;

    // Try cloud object storage first
    if (process.env.PRIVATE_OBJECT_DIR) {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      const objectPath = objectStorageService.normalizeObjectEntityPath(uploadURL);
      res.json(RequestUploadUrlResponse.parse({ uploadURL, objectPath, metadata: { name, size, contentType } }));
      return;
    }

    // Local storage fallback (for deployments without cloud storage)
    ensureUploadsDir();
    const fileId = randomUUID();
    const proto = req.headers["x-forwarded-proto"] ?? req.protocol;
    const host = req.headers["x-forwarded-host"] ?? req.get("host");
    const baseUrl = `${proto}://${host}`;
    const uploadURL = `${baseUrl}/api/storage/local-upload/${fileId}`;
    const objectPath = `/local-objects/${fileId}`;
    res.json(RequestUploadUrlResponse.parse({ uploadURL, objectPath, metadata: { name, size, contentType } }));
  } catch (error) {
    req.log.error({ err: error }, "Error generating upload URL");
    res.status(500).json({ error: "Failed to generate upload URL" });
  }
});

/**
 * PUT /storage/local-upload/:fileId
 *
 * Receive a file binary and persist it to disk.
 * Used as the upload target when cloud storage is not configured.
 */
router.put("/storage/local-upload/:fileId", (req: Request, res: Response) => {
  const { fileId } = req.params;
  if (!fileId || !/^[0-9a-f-]{36}$/.test(fileId)) {
    res.status(400).json({ error: "Invalid file ID" });
    return;
  }
  ensureUploadsDir();
  const filePath = join(LOCAL_UPLOADS_DIR, fileId);
  const writeStream = createWriteStream(filePath);
  req.pipe(writeStream);
  writeStream.on("finish", () => res.status(200).json({ ok: true }));
  writeStream.on("error", (err) => {
    req.log.error({ err }, "Local upload write error");
    res.status(500).json({ error: "Upload failed" });
  });
});

/**
 * GET /storage/local-objects/:fileId
 *
 * Serve a locally stored uploaded file.
 */
router.get("/storage/local-objects/:fileId", (req: Request, res: Response) => {
  const { fileId } = req.params;
  if (!fileId || !/^[0-9a-f-]{36}$/.test(fileId)) {
    res.status(400).json({ error: "Invalid file ID" });
    return;
  }
  const filePath = join(LOCAL_UPLOADS_DIR, fileId);
  if (!existsSync(filePath)) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  const stream = createReadStream(filePath);
  stream.on("error", () => res.status(500).json({ error: "Failed to read file" }));
  stream.pipe(res);
});

/**
 * GET /storage/public-objects/*
 *
 * Serve public assets from PUBLIC_OBJECT_SEARCH_PATHS.
 */
router.get("/storage/public-objects/*filePath", async (req: Request, res: Response) => {
  try {
    const raw = req.params.filePath;
    const filePath = Array.isArray(raw) ? raw.join("/") : raw;
    const file = await objectStorageService.searchPublicObject(filePath);
    if (!file) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    const response = await objectStorageService.downloadObject(file);

    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));

    if (response.body) {
      const nodeStream = Readable.fromWeb(response.body as ReadableStream<Uint8Array>);
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (error) {
    req.log.error({ err: error }, "Error serving public object");
    res.status(500).json({ error: "Failed to serve public object" });
  }
});

/**
 * GET /storage/objects/*
 *
 * Serve object entities from PRIVATE_OBJECT_DIR (cloud storage).
 */
router.get("/storage/objects/*path", async (req: Request, res: Response) => {
  try {
    const raw = req.params.path;
    const wildcardPath = Array.isArray(raw) ? raw.join("/") : raw;
    const objectPath = `/objects/${wildcardPath}`;
    const objectFile = await objectStorageService.getObjectEntityFile(objectPath);

    const response = await objectStorageService.downloadObject(objectFile);

    res.status(response.status);
    response.headers.forEach((value, key) => res.setHeader(key, value));

    if (response.body) {
      const nodeStream = Readable.fromWeb(response.body as ReadableStream<Uint8Array>);
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      req.log.warn({ err: error }, "Object not found");
      res.status(404).json({ error: "Object not found" });
      return;
    }
    req.log.error({ err: error }, "Error serving object");
    res.status(500).json({ error: "Failed to serve object" });
  }
});

export default router;
