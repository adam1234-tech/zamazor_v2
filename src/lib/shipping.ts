import type { PrismaClient, Prisma } from "@prisma/client";
import { getServerEnv } from "@/lib/env";
import {
  normalizeCityToken,
  resolveZoneCodeForCity,
  SHIPPING_ZONE_DEFAULTS,
} from "@/lib/morocco";

export interface ShippingQuote {
  zoneCode: string;
  labelFr: string;
  labelAr: string;
  labelEn: string;
  etaDays: string;
  baseFeeCentimes: number;
  shippingCentimes: number;
  freeShippingThresholdCentimes: number;
  freeShippingApplied: boolean;
  remainingForFreeShippingCentimes: number;
}

type DbLike = PrismaClient | Prisma.TransactionClient;

export async function calculateShippingQuote(
  db: DbLike,
  params: { city: string; subtotalCentimes: number },
): Promise<ShippingQuote> {
  const threshold = getServerEnv().FREE_SHIPPING_THRESHOLD_CENTIMES;
  const normalizedCity = normalizeCityToken(params.city);

  const rules = await db.shippingZoneRule.findMany({
    orderBy: { feeCentimes: "asc" },
  });

  const matchedRule =
    rules.find((rule) =>
      rule.cities.some((c) => normalizeCityToken(c) === normalizedCity),
    ) ??
    rules.find((rule) => rule.isDefault) ??
    null;

  const fallbackZoneCode = resolveZoneCodeForCity(params.city);
  const fallback = SHIPPING_ZONE_DEFAULTS[fallbackZoneCode];

  const baseFeeCentimes = matchedRule ? matchedRule.feeCentimes : fallback.feeCentimes;
  const freeShippingApplied = threshold > 0 && params.subtotalCentimes >= threshold;
  const shippingCentimes = freeShippingApplied ? 0 : baseFeeCentimes;
  const remainingForFreeShippingCentimes = freeShippingApplied
    ? 0
    : Math.max(0, threshold - params.subtotalCentimes);

  return {
    zoneCode: matchedRule ? matchedRule.code : fallback.code,
    labelFr: matchedRule ? matchedRule.labelFr : fallback.labelFr,
    labelAr: matchedRule ? matchedRule.labelAr : fallback.labelAr,
    labelEn: matchedRule ? matchedRule.labelEn : fallback.labelEn,
    etaDays: matchedRule ? matchedRule.etaDays : fallback.etaDays,
    baseFeeCentimes,
    shippingCentimes,
    freeShippingThresholdCentimes: threshold,
    freeShippingApplied,
    remainingForFreeShippingCentimes,
  };
}
