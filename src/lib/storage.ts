import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { put as blobPut } from "@vercel/blob";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseStorageConfigured, isVercelBlobConfigured } from "./db";

export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

export const IMAGE_MIME_MAP: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
};

export const VIDEO_MIME_MAP: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/x-m4v": ".m4v",
};

export const ALLOWED_MIME_TYPES = new Set([
  ...Object.keys(IMAGE_MIME_MAP),
  ...Object.keys(VIDEO_MIME_MAP),
]);

export const EXT_TO_CONTENT_TYPE: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
};

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB
export const MAX_VIDEO_BYTES = 120 * 1024 * 1024; // 120 MB (local / Supabase)

export function verifyMagicBytes(buffer: Buffer, mime: string): boolean {
  if (buffer.length < 12) return false;
  switch (mime) {
    case "image/jpeg":
    case "image/jpg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case "image/gif":
      return (
        buffer[0] === 0x47 &&
        buffer[1] === 0x49 &&
        buffer[2] === 0x46 &&
        buffer[3] === 0x38
      );
    case "image/webp":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "image/avif":
      return buffer.subarray(4, 8).toString("ascii") === "ftyp";
    case "video/mp4":
    case "video/quicktime":
    case "video/x-m4v":
      return buffer.subarray(4, 8).toString("ascii") === "ftyp";
    case "video/webm":
      return (
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    default:
      return false;
  }
}

export interface StoredUploadResult {
  url: string;
  filename: string;
  contentType: string;
  size: number;
  kind: "image" | "video";
  provider: "vercel-blob" | "supabase-storage" | "local";
}

export function resolveExtensionFromMime(mime: string): string | null {
  return IMAGE_MIME_MAP[mime] || VIDEO_MIME_MAP[mime] || null;
}

export async function saveUploadedFile(
  buffer: Buffer,
  contentType: string,
  originalName: string
): Promise<StoredUploadResult> {
  const normalizedMime = contentType.toLowerCase().trim();
  const ext = resolveExtensionFromMime(normalizedMime);
  if (!ext || !ALLOWED_MIME_TYPES.has(normalizedMime)) {
    throw new Error(
      "Unsupported file type. Upload JPG, PNG, WebP, GIF, AVIF images or MP4, WebM, MOV videos."
    );
  }

  const isVideo = normalizedMime.startsWith("video/");
  const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (buffer.byteLength === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (buffer.byteLength > maxBytes) {
    throw new Error(
      isVideo
        ? "Video exceeds maximum upload size (120 MB). Use an embed URL or Vercel Blob for larger videos."
        : "Image exceeds maximum upload size (15 MB)."
    );
  }

  if (!verifyMagicBytes(buffer, normalizedMime)) {
    throw new Error("File contents do not match the declared media type.");
  }

  const safeBase = originalName
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const uniqueName = `${safeBase || "media"}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;

  // 1. Vercel Blob (preferred for cloud deployments)
  if (isVercelBlobConfigured()) {
    const blob = await blobPut(`portfolio/${uniqueName}`, buffer, {
      access: "public",
      contentType: normalizedMime,
      addRandomSuffix: false,
    });
    return {
      url: blob.url,
      filename: uniqueName,
      contentType: normalizedMime,
      size: buffer.byteLength,
      kind: isVideo ? "video" : "image",
      provider: "vercel-blob",
    };
  }

  // 2. Supabase Storage
  if (isSupabaseStorageConfigured()) {
    const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "portfolio-media";
    const supabase = createClient(
      process.env.SUPABASE_URL!.trim(),
      process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(),
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    const objectPath = `uploads/${uniqueName}`;
    const { error } = await supabase.storage
      .from(bucket)
      .upload(objectPath, buffer, {
        contentType: normalizedMime,
        upsert: false,
      });
    if (error) {
      throw new Error(
        `Supabase Storage upload failed (${error.message}). Ensure the "${bucket}" public bucket exists.`
      );
    }
    const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
    return {
      url: data.publicUrl,
      filename: uniqueName,
      contentType: normalizedMime,
      size: buffer.byteLength,
      kind: isVideo ? "video" : "image",
      provider: "supabase-storage",
    };
  }

  // 3. Local disk storage fallback
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const destination = path.join(LOCAL_UPLOAD_DIR, uniqueName);
  await fs.writeFile(destination, buffer);
  return {
    url: `/api/media/${uniqueName}`,
    filename: uniqueName,
    contentType: normalizedMime,
    size: buffer.byteLength,
    kind: isVideo ? "video" : "image",
    provider: "local",
  };
}
