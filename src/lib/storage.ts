import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { dataDir } from "@/lib/db";

/**
 * Local-disk file storage. Files live under DATA_DIR/uploads/<userId>/<random>.<ext>
 * and are only served through authenticated route handlers.
 * Swap this module for S3/GCS/Supabase Storage in production (same interface).
 */

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export const ALLOWED_UPLOADS: Record<string, string[]> = {
  pdf: ["application/pdf"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  txt: ["text/plain"],
  md: ["text/markdown", "text/plain", "text/x-markdown"],
  png: ["image/png"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  webp: ["image/webp"],
  mp4: ["video/mp4"],
  webm: ["video/webm"],
};

export function extOf(filename: string): string {
  return path.extname(filename).slice(1).toLowerCase();
}

export function sanitizeFilename(name: string): string {
  const base = path.basename(name).replace(/[^\w.\- ()&,]+/g, "_").slice(0, 160);
  return base || "upload";
}

export function mimeFor(ext: string): string {
  return ALLOWED_UPLOADS[ext]?.[0] ?? "application/octet-stream";
}

function uploadsRoot() {
  return path.join(dataDir(), "uploads");
}

function resolveKey(key: string): string {
  const root = uploadsRoot();
  const full = path.resolve(root, key);
  if (!full.startsWith(root + path.sep)) throw new Error("Invalid storage key");
  return full;
}

export async function saveUpload(userId: string, ext: string, data: Buffer): Promise<string> {
  if (!/^[\w-]+$/.test(userId) || !/^[a-z0-9]+$/.test(ext)) throw new Error("Invalid upload");
  const key = `${userId}/${crypto.randomUUID()}.${ext}`;
  const full = resolveKey(key);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, data);
  return key;
}

export async function readUpload(key: string): Promise<Buffer> {
  return fs.readFile(resolveKey(key));
}

export async function deleteUpload(key: string): Promise<void> {
  await fs.rm(resolveKey(key), { force: true });
}
