import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getServerEnv } from "@/lib/env";
import { ValidationError } from "@/lib/errors";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

interface DetectedImageType {
  mime: "image/jpeg" | "image/png" | "image/webp";
  ext: "jpg" | "png" | "webp";
}

/**
 * Verifies real image magic bytes to prevent spoofed Content-Type uploads
 * and deliberately excludes SVG to block stored-XSS vectors.
 */
function detectAllowedImageType(buffer: Buffer): DetectedImageType | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: "image/jpeg", ext: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: "image/png", ext: "png" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mime: "image/webp", ext: "webp" };
  }

  return null;
}

export interface StoredUpload {
  key: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface StorageAdapter {
  uploadImage(buffer: Buffer): Promise<StoredUpload>;
  deleteImage(key: string): Promise<void>;
}

class LocalStorageAdapter implements StorageAdapter {
  async uploadImage(buffer: Buffer): Promise<StoredUpload> {
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      throw new ValidationError("Image must be between 1 byte and 5 MB.");
    }
    const detected = detectAllowedImageType(buffer);
    if (!detected) {
      throw new ValidationError("Only JPEG, PNG, and WebP images are allowed.");
    }

    const env = getServerEnv();
    const uploadDir = path.resolve(process.cwd(), env.LOCAL_UPLOAD_DIR);
    await mkdir(uploadDir, { recursive: true });

    const filename = `${randomUUID()}.${detected.ext}`;
    const destination = path.resolve(uploadDir, filename);
    if (!destination.startsWith(uploadDir + path.sep)) {
      throw new ValidationError("Invalid upload destination path.");
    }

    await writeFile(destination, buffer, { flag: "wx" });

    const baseUrl = env.STORAGE_PUBLIC_BASE_URL.replace(/\/+$/, "");
    return {
      key: filename,
      url: `${baseUrl}/${filename}`,
      mimeType: detected.mime,
      sizeBytes: buffer.length,
    };
  }

  async deleteImage(key: string): Promise<void> {
    const safeKey = path.basename(key);
    const env = getServerEnv();
    const uploadDir = path.resolve(process.cwd(), env.LOCAL_UPLOAD_DIR);
    const target = path.resolve(uploadDir, safeKey);
    if (!target.startsWith(uploadDir + path.sep)) {
      return;
    }
    await unlink(target);
  }
}

class S3StorageAdapter implements StorageAdapter {
  private client: S3Client | null = null;

  private getClient(): S3Client {
    if (this.client) return this.client;
    const env = getServerEnv();
    if (!env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY || !env.S3_BUCKET) {
      throw new Error("S3 storage credentials are not configured.");
    }
    this.client = new S3Client({
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT,
      forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      },
    });
    return this.client;
  }

  async uploadImage(buffer: Buffer): Promise<StoredUpload> {
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      throw new ValidationError("Image must be between 1 byte and 5 MB.");
    }
    const detected = detectAllowedImageType(buffer);
    if (!detected) {
      throw new ValidationError("Only JPEG, PNG, and WebP images are allowed.");
    }

    const env = getServerEnv();
    const key = `products/${randomUUID()}.${detected.ext}`;

    await this.getClient().send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: detected.mime,
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );

    const baseUrl = env.STORAGE_PUBLIC_BASE_URL.replace(/\/+$/, "");
    return {
      key,
      url: `${baseUrl}/${key}`,
      mimeType: detected.mime,
      sizeBytes: buffer.length,
    };
  }

  async deleteImage(key: string): Promise<void> {
    const env = getServerEnv();
    await this.getClient().send(
      new DeleteObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
      }),
    );
  }
}

export function getStorageAdapter(): StorageAdapter {
  const env = getServerEnv();
  return env.STORAGE_DRIVER === "s3"
    ? new S3StorageAdapter()
    : new LocalStorageAdapter();
}
