import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "../config/env";

export interface StoredFileResult {
  fileName: string;
  storedPath: string;
  storageProvider: "local" | "supabase";
  fileSize: number;
  mimeType: string;
}

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

let supabaseAdmin: SupabaseClient | null = null;
function getSupabaseAdmin(): SupabaseClient {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required when STORAGE_PROVIDER=supabase"
    );
  }
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { persistSession: false },
    });
  }
  return supabaseAdmin;
}

export function validateUploadBuffer(
  mimetype: string,
  size: number
): string | null {
  if (!ALLOWED_MIME_TYPES.has(mimetype)) {
    return "Invalid file type. Allowed formats: PDF, PNG, JPEG, WEBP.";
  }
  if (size <= 0 || size > MAX_FILE_SIZE_BYTES) {
    return "File size must be between 1 byte and 5 MB.";
  }
  return null;
}

export async function saveUploadedBuffer(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  size: number;
  folder: string;
}): Promise<StoredFileResult> {
  const safeOriginal = params.originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}-${safeOriginal}`;
  const objectKey = `${params.folder}/${uniqueName}`;

  if (env.storageProvider === "supabase") {
    const sb = getSupabaseAdmin();
    const { error } = await sb.storage
      .from(env.supabaseStorageBucket)
      .upload(objectKey, params.buffer, {
        contentType: params.mimeType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }

    return {
      fileName: params.originalName,
      storedPath: `/api/uploads/${objectKey}`,
      storageProvider: "supabase",
      fileSize: params.size,
      mimeType: params.mimeType,
    };
  }

  const baseDir = path.resolve(process.cwd(), env.localUploadDir);
  const targetDir = path.join(baseDir, params.folder);
  await fs.mkdir(targetDir, { recursive: true });

  const fullPath = path.join(targetDir, uniqueName);
  await fs.writeFile(fullPath, params.buffer);

  return {
    fileName: params.originalName,
    storedPath: `/api/uploads/${objectKey}`,
    storageProvider: "local",
    fileSize: params.size,
    mimeType: params.mimeType,
  };
}

export async function readStoredFile(params: {
  folder: string;
  filename: string;
  storageProvider?: string;
}): Promise<{ buffer: Buffer; contentType: string }> {
  const objectKey = `${params.folder}/${params.filename}`;
  const ext = path.extname(params.filename).toLowerCase();
  const contentType =
    ext === ".pdf"
      ? "application/pdf"
      : ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";

  if (
    params.storageProvider === "supabase" ||
    (env.storageProvider === "supabase" && !params.storageProvider)
  ) {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.storage
      .from(env.supabaseStorageBucket)
      .download(objectKey);
    if (error || !data) {
      throw new Error("File not found in Supabase Storage");
    }
    const arrayBuffer = await data.arrayBuffer();
    return { buffer: Buffer.from(arrayBuffer), contentType };
  }

  const baseDir = path.resolve(process.cwd(), env.localUploadDir);
  const requested = path.resolve(baseDir, params.folder, params.filename);
  if (!requested.startsWith(baseDir + path.sep)) {
    throw new Error("Invalid file path");
  }
  const buffer = await fs.readFile(requested);
  return { buffer, contentType };
}
