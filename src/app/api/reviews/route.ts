import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { assertSameOriginRequest } from "@/lib/csrf";
import { prisma } from "@/lib/db";
import { NotFoundError, toErrorResponse } from "@/lib/errors";
import { consumeRateLimit, extractClientIp } from "@/lib/rate-limit";
import { reviewSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    assertSameOriginRequest(request.headers);
    const ip = extractClientIp(request.headers);
    await consumeRateLimit({
      key: `review:${ip}`,
      limit: 10,
      windowSeconds: 300,
      errorMessage: "Trop d'avis envoyés récemment. Veuillez patienter.",
    });

    const session = await getSession();
    const parsed = reviewSchema.parse(await request.json());

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({
        where: { id: parsed.productId, isActive: true, isArchived: false },
        select: { id: true },
      });
      if (!product) {
        throw new NotFoundError("Produit introuvable.");
      }

      const review = await tx.review.create({
        data: {
          productId: parsed.productId,
          userId: session?.user.id ?? null,
          authorName: parsed.authorName,
          rating: parsed.rating,
          title: parsed.title,
          body: parsed.body,
          isVerified: Boolean(session),
        },
      });

      const aggregate = await tx.review.aggregate({
        where: { productId: parsed.productId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      const avg = aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(2)) : 0;
      await tx.product.update({
        where: { id: parsed.productId },
        data: {
          ratingAvg: avg,
          reviewCount: aggregate._count.rating,
        },
      });

      return { review, ratingAvg: avg, reviewCount: aggregate._count.rating };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
