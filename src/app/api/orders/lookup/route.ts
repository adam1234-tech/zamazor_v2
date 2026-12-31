import { NextRequest, NextResponse } from "next/server";
import { assertSameOriginRequest } from "@/lib/csrf";
import { prisma } from "@/lib/db";
import { NotFoundError, toErrorResponse } from "@/lib/errors";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";
import { guestOrderLookupSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    assertSameOriginRequest(request.headers);
    const ip = extractClientIp(request.headers);
    await consumeRateLimit({
      key: `order-lookup:${ip}`,
      limit: 20,
      windowSeconds: 300,
      errorMessage: "Trop de recherches. Veuillez patienter quelques minutes.",
    });

    const parsed = guestOrderLookupSchema.parse(await request.json());

    const order = await prisma.order.findFirst({
      where: {
        code: parsed.code,
        customerPhone: parsed.phone,
      },
      include: {
        items: {
          select: {
            id: true,
            productSlugSnapshot: true,
            titleSnapshot: true,
            variantLabelSnapshot: true,
            skuSnapshot: true,
            imageSnapshot: true,
            unitPriceCentimes: true,
            quantity: true,
            lineTotalCentimes: true,
          },
        },
        auditLogs: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            fromStatus: true,
            toStatus: true,
            createdAt: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundError(
        "Aucune commande trouvée avec ce numéro et ce téléphone.",
      );
    }

    return NextResponse.json(
      {
        order: {
          code: order.code,
          status: order.status,
          codStatus: order.codStatus,
          paymentMethod: order.paymentMethod,
          customerName: order.customerName,
          city: order.city,
          neighborhood: order.neighborhood,
          shippingZoneCode: order.shippingZoneCode,
          subtotalCentimes: order.subtotalCentimes,
          discountCentimes: order.discountCentimes,
          couponCodeSnapshot: order.couponCodeSnapshot,
          shippingCentimes: order.shippingCentimes,
          totalCentimes: order.totalCentimes,
          freeShippingApplied: order.freeShippingApplied,
          createdAt: order.createdAt.toISOString(),
          confirmedAt: order.confirmedAt?.toISOString() ?? null,
          shippedAt: order.shippedAt?.toISOString() ?? null,
          deliveredAt: order.deliveredAt?.toISOString() ?? null,
          cancelledAt: order.cancelledAt?.toISOString() ?? null,
          items: order.items,
          timeline: order.auditLogs.map((log) => ({
            id: log.id,
            toStatus: log.toStatus,
            createdAt: log.createdAt.toISOString(),
          })),
        },
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
