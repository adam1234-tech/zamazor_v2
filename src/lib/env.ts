import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  TRUSTED_ORIGINS: z.string().optional(),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET must be at least 32 characters"),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(720).default(168),
  WHATSAPP_MERCHANT_NUMBER: z
    .string()
    .regex(/^\d{9,15}$/, "WHATSAPP_MERCHANT_NUMBER must be digits only (e.g. 212612345678)")
    .default("212600000000"),
  FREE_SHIPPING_THRESHOLD_CENTIMES: z.coerce
    .number()
    .int()
    .min(0)
    .default(49900),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  LOCAL_UPLOAD_DIR: z.string().default("public/uploads"),
  STORAGE_PUBLIC_BASE_URL: z.string().default("/uploads"),
  S3_ENDPOINT: z.string().optional(),
  S3_REGION: z.string().default("auto"),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: z.enum(["true", "false"]).default("false"),
  CMI_MERCHANT_ID: z.string().optional(),
  CMI_STORE_KEY: z.string().optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedServerEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedServerEnv) {
    return cachedServerEnv;
  }

  const parsed = serverEnvSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    APP_URL: process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    TRUSTED_ORIGINS: process.env.TRUSTED_ORIGINS,
    SESSION_SECRET:
      process.env.SESSION_SECRET ??
      (process.env.NODE_ENV === "production"
        ? undefined
        : "dev-only-zamazor-session-secret-change-in-production-0001"),
    SESSION_TTL_HOURS: process.env.SESSION_TTL_HOURS,
    WHATSAPP_MERCHANT_NUMBER:
      process.env.WHATSAPP_MERCHANT_NUMBER ??
      process.env.NEXT_PUBLIC_WHATSAPP_MERCHANT_NUMBER ??
      "212600000000",
    FREE_SHIPPING_THRESHOLD_CENTIMES:
      process.env.FREE_SHIPPING_THRESHOLD_CENTIMES ??
      process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD_CENTIMES ??
      49900,
    STORAGE_DRIVER: process.env.STORAGE_DRIVER,
    LOCAL_UPLOAD_DIR: process.env.LOCAL_UPLOAD_DIR,
    STORAGE_PUBLIC_BASE_URL: process.env.STORAGE_PUBLIC_BASE_URL,
    S3_ENDPOINT: process.env.S3_ENDPOINT || undefined,
    S3_REGION: process.env.S3_REGION,
    S3_BUCKET: process.env.S3_BUCKET || undefined,
    S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID || undefined,
    S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY || undefined,
    S3_FORCE_PATH_STYLE: process.env.S3_FORCE_PATH_STYLE,
    CMI_MERCHANT_ID: process.env.CMI_MERCHANT_ID || undefined,
    CMI_STORE_KEY: process.env.CMI_STORE_KEY || undefined,
  });

  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  if (parsed.data.STORAGE_DRIVER === "s3") {
    if (
      !parsed.data.S3_BUCKET ||
      !parsed.data.S3_ACCESS_KEY_ID ||
      !parsed.data.S3_SECRET_ACCESS_KEY
    ) {
      throw new Error(
        "Invalid environment configuration: S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY are required when STORAGE_DRIVER=s3",
      );
    }
  }

  cachedServerEnv = parsed.data;
  return cachedServerEnv;
}

export function getTrustedOrigins(): string[] {
  const env = getServerEnv();
  const base = env.TRUSTED_ORIGINS
    ? env.TRUSTED_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean)
    : [env.APP_URL];
  return Array.from(new Set(base.map((origin) => origin.replace(/\/+$/, ""))));
}

export const PUBLIC_CONFIG = {
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  whatsappMerchantNumber: (
    process.env.NEXT_PUBLIC_WHATSAPP_MERCHANT_NUMBER ?? "212600000000"
  ).replace(/[^\d]/g, ""),
  freeShippingThresholdCentimes: Number.parseInt(
    process.env.NEXT_PUBLIC_FREE_SHIPPING_THRESHOLD_CENTIMES ?? "49900",
    10,
  ) || 49900,
  defaultLocale:
    process.env.NEXT_PUBLIC_DEFAULT_LOCALE === "ar" ||
    process.env.NEXT_PUBLIC_DEFAULT_LOCALE === "en"
      ? process.env.NEXT_PUBLIC_DEFAULT_LOCALE
      : "fr",
} as const;
