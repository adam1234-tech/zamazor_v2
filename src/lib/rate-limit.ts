import { prisma } from "@/lib/db";
import { RateLimitError } from "@/lib/errors";

export interface RateLimitConfig {
  key: string;
  limit: number;
  windowSeconds: number;
  errorMessage?: string;
}

export async function consumeRateLimit(config: RateLimitConfig): Promise<{
  remaining: number;
  resetAt: Date;
}> {
  const now = new Date();
  const windowMs = config.windowSeconds * 1000;
  const nextExpiry = new Date(now.getTime() + windowMs);

  const result = await prisma.$transaction(async (tx) => {
    // Periodic opportunistic cleanup of expired buckets
    if (now.getSeconds() === 0) {
      await tx.rateLimitBucket.deleteMany({
        where: { expiresAt: { lt: now } },
      });
    }

    const existing = await tx.rateLimitBucket.findUnique({
      where: { key: config.key },
    });

    if (!existing || existing.expiresAt <= now) {
      return tx.rateLimitBucket.upsert({
        where: { key: config.key },
        create: {
          key: config.key,
          count: 1,
          windowStart: now,
          expiresAt: nextExpiry,
        },
        update: {
          count: 1,
          windowStart: now,
          expiresAt: nextExpiry,
        },
      });
    }

    return tx.rateLimitBucket.update({
      where: { key: config.key },
      data: {
        count: { increment: 1 },
      },
    });
  });

  if (result.count > config.limit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((result.expiresAt.getTime() - now.getTime()) / 1000),
    );
    throw new RateLimitError(
      config.errorMessage ?? "Too many requests. Please try again shortly.",
      retryAfterSeconds,
    );
  }

  return {
    remaining: Math.max(0, config.limit - result.count),
    resetAt: result.expiresAt,
  };
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = headers.get("x-real-ip");
  if (realIp) return realIp.trim().slice(0, 64);
  return "unknown";
}
