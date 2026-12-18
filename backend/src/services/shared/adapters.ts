import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname, extname, relative, resolve } from "node:path";
import { Errors } from "./errors";

export interface StorageUploadInput {
  fileName: string;
  mimeType: string;
  bytes: Uint8Array;
  folder?: string;
}

export interface StorageUploadResult {
  url: string;
  fileSizeBytes: number;
}

export interface StoredFileObject {
  mimeType: string;
  bytes: Uint8Array;
}

export interface StorageAdapter {
  upload(input: StorageUploadInput): Promise<StorageUploadResult>;
  delete(url: string): Promise<void>;
  read?(url: string): Promise<StoredFileObject | null>;
}

export interface PasswordResetMailPayload {
  to: string;
  fullName: string;
  resetToken: string;
  expiresAt: Date;
}

export interface MailAdapter {
  sendPasswordReset(payload: PasswordResetMailPayload): Promise<void>;
}

function normalizeStorageKey(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const cleaned = trimmed.replace(/^\/+/, "");
  if (!cleaned || cleaned.includes("..")) return null;
  return `/${cleaned}`;
}

function sanitizeFileName(fileName: string): string {
  return (
    fileName
      .trim()
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "asset"
  );
}

function sanitizeFolder(folder?: string): string {
  const cleaned = (folder ?? "uploads")
    .replace(/[^a-zA-Z0-9/_-]+/g, "-")
    .replace(/^\/+|\/+$/g, "");
  return cleaned || "uploads";
}

function inferMimeTypeFromExtension(filePath: string): string {
  switch (extname(filePath).toLowerCase()) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    case ".avif":
      return "image/avif";
    case ".mp4":
      return "video/mp4";
    case ".webm":
      return "video/webm";
    case ".mov":
      return "video/quicktime";
    default:
      return "application/octet-stream";
  }
}

/**
 * Default in-memory storage adapter for local development and tests.
 * Production deployments can swap in S3/R2/local-disk implementations.
 */
export class InMemoryStorageAdapter implements StorageAdapter {
  private readonly files = new Map<string, StoredFileObject>();

  async upload(input: StorageUploadInput): Promise<StorageUploadResult> {
    if (input.bytes.byteLength <= 0) {
      throw Errors.validation("Uploaded file cannot be empty");
    }
    const safeName = sanitizeFileName(input.fileName);
    const folder = sanitizeFolder(input.folder);
    const key = `/${folder}/${crypto.randomUUID()}-${safeName}`;
    this.files.set(key, {
      mimeType: input.mimeType,
      bytes: new Uint8Array(input.bytes),
    });
    return {
      url: key,
      fileSizeBytes: input.bytes.byteLength,
    };
  }

  async read(url: string): Promise<StoredFileObject | null> {
    const key = normalizeStorageKey(url);
    if (!key) return null;
    const entry = this.files.get(key);
    if (!entry) return null;
    return {
      mimeType: entry.mimeType,
      bytes: new Uint8Array(entry.bytes),
    };
  }

  async delete(url: string): Promise<void> {
    const key = normalizeStorageKey(url);
    if (key) {
      this.files.delete(key);
    }
  }

  has(url: string): boolean {
    const key = normalizeStorageKey(url);
    return key ? this.files.has(key) : false;
  }

  size(): number {
    return this.files.size;
  }
}

/**
 * Local filesystem storage adapter with path-traversal protection and sidecar MIME metadata.
 */
export class LocalDiskStorageAdapter implements StorageAdapter {
  private readonly rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = resolve(rootDir);
  }

  private resolveSafePath(url: string): string | null {
    const key = normalizeStorageKey(url);
    if (!key) return null;
    const relKey = key.slice(1);
    const fullPath = resolve(this.rootDir, relKey);
    const rel = relative(this.rootDir, fullPath);
    if (!rel || rel.startsWith("..") || rel.includes(`..${process.platform === "win32" ? "\\" : "/"}`)) {
      return null;
    }
    return fullPath;
  }

  async upload(input: StorageUploadInput): Promise<StorageUploadResult> {
    if (input.bytes.byteLength <= 0) {
      throw Errors.validation("Uploaded file cannot be empty");
    }
    const safeName = sanitizeFileName(input.fileName);
    const folder = sanitizeFolder(input.folder);
    const key = `/${folder}/${crypto.randomUUID()}-${safeName}`;
    const fullPath = this.resolveSafePath(key);
    if (!fullPath) {
      throw Errors.validation("Invalid storage path");
    }

    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, input.bytes);
    await writeFile(
      `${fullPath}.meta.json`,
      JSON.stringify({ mimeType: input.mimeType }),
      "utf8",
    );

    return {
      url: key,
      fileSizeBytes: input.bytes.byteLength,
    };
  }

  async read(url: string): Promise<StoredFileObject | null> {
    const fullPath = this.resolveSafePath(url);
    if (!fullPath || fullPath.endsWith(".meta.json")) {
      return null;
    }
    try {
      const bytes = await readFile(fullPath);
      let mimeType = inferMimeTypeFromExtension(fullPath);
      try {
        const metaRaw = await readFile(`${fullPath}.meta.json`, "utf8");
        const meta = JSON.parse(metaRaw) as { mimeType?: unknown };
        if (typeof meta.mimeType === "string" && meta.mimeType.length > 0) {
          mimeType = meta.mimeType;
        }
      } catch {
        // Fallback to inferred MIME type when metadata sidecar is absent
      }
      return {
        mimeType,
        bytes: new Uint8Array(bytes),
      };
    } catch {
      return null;
    }
  }

  async delete(url: string): Promise<void> {
    const fullPath = this.resolveSafePath(url);
    if (!fullPath || fullPath.endsWith(".meta.json")) return;
    await Promise.allSettled([
      unlink(fullPath),
      unlink(`${fullPath}.meta.json`),
    ]);
  }
}

export class NoopMailAdapter implements MailAdapter {
  async sendPasswordReset(_payload: PasswordResetMailPayload): Promise<void> {
    // Intentionally a no-op when no email provider is configured.
  }
}
