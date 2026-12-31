import { NextRequest, NextResponse } from "next/server";
import { StockReason } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { assertValidCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/db";
import { toErrorResponse } from "@/lib/errors";
import { adminProductCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const q = sp.get("q")?.trim() ?? "";
    const includeArchived = sp.get("archived") === "true";

    const products = await prisma.product.findMany({
      where: {
        ...(includeArchived ? {} : { isArchived: false }),
        ...(q
          ? {
              OR: [
                { titleFr: { contains: q, mode: "insensitive" } },
                { sku: { contains: q, mode: "insensitive" } },
                { brand: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ updatedAt: "desc" }],
      include: {
        category: { select: { id: true, nameFr: true, slug: true } },
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        variants: { orderBy: [{ isDefault: "desc" }, { sku: "asc" }] },
      },
    });

    return NextResponse.json(
      {
        products: products.map((p) => ({
          ...p,
          ratingAvg: Number(p.ratingAvg),
        })),
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdmin();
    assertValidCsrf(request.headers, session.csrfToken);

    const parsed = adminProductCreateSchema.parse(await request.json());

    const created = await prisma.$transaction(async (tx) => {
      const hasPrimaryImage = parsed.images.some((img) => img.isPrimary);
      const hasDefaultVariant = parsed.variants.some((v) => v.isDefault);

      const product = await tx.product.create({
        data: {
          slug: parsed.slug,
          sku: parsed.sku,
          barcode: parsed.barcode ?? null,
          brand: parsed.brand,
          categoryId: parsed.categoryId,
          titleFr: parsed.titleFr,
          titleAr: parsed.titleAr,
          titleEn: parsed.titleEn,
          descriptionFr: parsed.descriptionFr,
          descriptionAr: parsed.descriptionAr,
          descriptionEn: parsed.descriptionEn,
          specsJson: parsed.specsJson,
          tags: parsed.tags.map((t) => t.toLowerCase()),
          basePriceCentimes: parsed.basePriceCentimes,
          compareAtPriceCentimes: parsed.compareAtPriceCentimes ?? null,
          isFeatured: parsed.isFeatured,
          isDeal: parsed.isDeal,
          isActive: parsed.isActive,
          isArchived: false,
          images: {
            create: parsed.images.map((img, idx) => ({
              url: img.url,
              alt: img.alt,
              sortOrder: img.sortOrder ?? idx,
              isPrimary: hasPrimaryImage ? img.isPrimary : idx === 0,
            })),
          },
          variants: {
            create: parsed.variants.map((v, idx) => ({
              sku: v.sku,
              label: v.label,
              color: v.color ?? null,
              size: v.size ?? null,
              spec: v.spec ?? null,
              priceCentimes: v.priceCentimes,
              compareAtPriceCentimes: v.compareAtPriceCentimes ?? null,
              stockQty: v.stockQty,
              lowStockThreshold: v.lowStockThreshold,
              isDefault: hasDefaultVariant ? v.isDefault : idx === 0,
              isActive: v.isActive,
            })),
          },
        },
        include: {
          category: { select: { id: true, nameFr: true, slug: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
          variants: { orderBy: [{ isDefault: "desc" }, { sku: "asc" }] },
        },
      });

      for (const variant of product.variants) {
        if (variant.stockQty > 0) {
          await tx.inventoryMovement.create({
            data: {
              variantId: variant.id,
              delta: variant.stockQty,
              reason: StockReason.RESTOCK,
              note: "Stock initial créé depuis /admin/products",
              actorId: session.user.id,
            },
          });
        }
      }

      return product;
    });

    return NextResponse.json(
      { product: { ...created, ratingAvg: Number(created.ratingAvg) } },
      { status: 201 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
