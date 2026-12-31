import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { assertValidCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/db";
import { NotFoundError, toErrorResponse } from "@/lib/errors";

export const dynamic = "force-dynamic";

const wishlistBodySchema = z.object({
  productId: z.string().trim().min(1),
});

export async function GET() {
  try {
    const session = await requireUser();
    const items = await prisma.wishlistItem.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          include: {
            category: {
              select: { slug: true, nameFr: true, nameAr: true, nameEn: true },
            },
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 1,
            },
            variants: {
              where: { isActive: true },
              orderBy: [{ isDefault: "desc" }, { priceCentimes: "asc" }],
            },
          },
        },
      },
    });

    const mapped = items
      .filter((item) => item.product.isActive && !item.product.isArchived)
      .map((item) => {
        const defaultVariant =
          item.product.variants.find((v) => v.isDefault && v.stockQty > 0) ??
          item.product.variants.find((v) => v.stockQty > 0) ??
          item.product.variants[0];

        return {
          id: item.product.id,
          slug: item.product.slug,
          sku: item.product.sku,
          brand: item.product.brand,
          titleFr: item.product.titleFr,
          titleAr: item.product.titleAr,
          titleEn: item.product.titleEn,
          categorySlug: item.product.category.slug,
          categoryNameFr: item.product.category.nameFr,
          categoryNameAr: item.product.category.nameAr,
          categoryNameEn: item.product.category.nameEn,
          imageUrl: item.product.images[0]?.url ?? "/products/placeholder.svg",
          imageAlt: item.product.images[0]?.alt ?? item.product.titleFr,
          priceCentimes: defaultVariant?.priceCentimes ?? item.product.basePriceCentimes,
          compareAtPriceCentimes:
            defaultVariant?.compareAtPriceCentimes ??
            item.product.compareAtPriceCentimes,
          ratingAvg: Number(item.product.ratingAvg),
          reviewCount: item.product.reviewCount,
          isFeatured: item.product.isFeatured,
          isDeal: item.product.isDeal,
          totalStock: item.product.variants.reduce(
            (sum, v) => sum + Math.max(0, v.stockQty),
            0,
          ),
          lowStockThreshold: defaultVariant?.lowStockThreshold ?? 5,
          defaultVariantId: defaultVariant?.id ?? "",
          defaultVariantLabel: defaultVariant?.label ?? "Standard",
          soldCount: item.product.soldCount,
        };
      });

    return NextResponse.json(
      { items: mapped, productIds: mapped.map((p) => p.id) },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireUser();
    assertValidCsrf(request.headers, session.csrfToken);

    const { productId } = wishlistBodySchema.parse(await request.json());
    const product = await prisma.product.findFirst({
      where: { id: productId, isActive: true, isArchived: false },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundError("Product not found");
    }

    await prisma.wishlistItem.upsert({
      where: {
        userId_productId: {
          userId: session.user.id,
          productId,
        },
      },
      create: { userId: session.user.id, productId },
      update: {},
    });

    return NextResponse.json({ saved: true, productId }, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await requireUser();
    assertValidCsrf(request.headers, session.csrfToken);

    const { productId } = wishlistBodySchema.parse(await request.json());
    await prisma.wishlistItem.deleteMany({
      where: { userId: session.user.id, productId },
    });

    return NextResponse.json({ saved: false, productId }, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
