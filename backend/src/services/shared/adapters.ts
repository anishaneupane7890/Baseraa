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

export interface StorageAdapter {
  upload(input: StorageUploadInput): Promise<StorageUploadResult>;
  delete(url: string): Promise<void>;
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

/**
 * Default in-memory storage adapter for local development and tests.
 * Production deployments can swap in S3/R2/local-disk implementations.
 */
export class InMemoryStorageAdapter implements StorageAdapter {
  private readonly files = new Map<
    string,
    { mimeType: string; bytes: Uint8Array }
  >();

  async upload(input: StorageUploadInput): Promise<StorageUploadResult> {
    if (input.bytes.byteLength <= 0) {
      throw Errors.validation("Uploaded file cannot be empty");
    }
    const safeName = input.fileName
      .trim()
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "asset";
    const folder = input.folder?.replace(/^\/+|\/+$/g, "") || "uploads";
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

  async delete(url: string): Promise<void> {
    this.files.delete(url);
  }

  has(url: string): boolean {
    return this.files.has(url);
  }

  size(): number {
    return this.files.size;
  }
}

export class NoopMailAdapter implements MailAdapter {
  async sendPasswordReset(_payload: PasswordResetMailPayload): Promise<void> {
    // Intentionally a no-op when no email provider is configured.
  }
}
