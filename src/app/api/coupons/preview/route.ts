import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { assertSameOriginRequest } from "@/lib/csrf";
import { toErrorResponse, ValidationError } from "@/lib/errors";
import {
  calculateDiscountCentimes,
  calculateLineTotalCentimes,
} from "@/lib/money";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";
import { calculateShippingQuote } from "@/lib/shipping";
import { couponCheckSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    assertSameOriginRequest(request.headers);
    const ip = extractClientIp(request.headers);
    await consumeRateLimit({
      key: `coupon-preview:${ip}`,
      limit: 30,
      windowSeconds: 60,
    });

    const parsed = couponCheckSchema.parse(await request.json());

    const variantIds = Array.from(new Set(parsed.items.map((i) => i.variantId)));
    const variants = await prisma.productVariant.findMany({
      where: {
        id: { in: variantIds },
        isActive: true,
        product: { isActive: true, isArchived: false },
      },
      select: { id: true, priceCentimes: true },
    });

    const priceByVariant = new Map(variants.map((v) => [v.id, v.priceCentimes]));
    let subtotalCentimes = 0;
    for (const item of parsed.items) {
      const unitPrice = priceByVariant.get(item.variantId);
      if (unitPrice === undefined) {
        throw new ValidationError("Un ou plusieurs articles sont indisponibles.");
      }
      subtotalCentimes += calculateLineTotalCentimes(unitPrice, item.quantity);
    }

    const coupon = await prisma.coupon.findUnique({
      where: { code: parsed.code },
    });
    const now = new Date();

    if (!coupon || !coupon.isActive) {
      throw new ValidationError("Code promo invalide ou inactif.");
    }
    if (coupon.startsAt && coupon.startsAt > now) {
      throw new ValidationError("Ce code promo n'est pas encore actif.");
    }
    if (coupon.expiresAt && coupon.expiresAt < now) {
      throw new ValidationError("Ce code promo a expiré.");
    }
    if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
      throw new ValidationError("Ce code promo a atteint sa limite d'utilisation.");
    }
    if (subtotalCentimes < coupon.minSubtotalCentimes) {
      throw new ValidationError(
        `Montant minimum requis : ${(coupon.minSubtotalCentimes / 100).toFixed(2)} DH.`,
      );
    }

    const discountCentimes = calculateDiscountCentimes({
      subtotalCentimes,
      type: coupon.type,
      value: coupon.value,
      maxDiscountCentimes: coupon.maxDiscountCentimes,
    });

    const shipping = await calculateShippingQuote(prisma, {
      city: parsed.city ?? "Casablanca",
      subtotalCentimes,
    });

    return NextResponse.json(
      {
        code: coupon.code,
        description: coupon.description,
        subtotalCentimes,
        discountCentimes,
        shippingCentimes: shipping.shippingCentimes,
        totalCentimes: Math.max(
          0,
          subtotalCentimes - discountCentimes + shipping.shippingCentimes,
        ),
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
