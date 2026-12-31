import { NextRequest, NextResponse } from "next/server";
import { StockReason } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { assertValidCsrf } from "@/lib/csrf";
import { prisma } from "@/lib/db";
import { NotFoundError, toErrorResponse } from "@/lib/errors";
import { adminProductUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, nameFr: true, slug: true } },
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        variants: { orderBy: [{ isDefault: "desc" }, { sku: "asc" }] },
      },
    });
    if (!product) {
      throw new NotFoundError("Product not found");
    }
    return NextResponse.json(
      { product: { ...product, ratingAvg: Number(product.ratingAvg) } },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAdmin();
    assertValidCsrf(request.headers, session.csrfToken);

    const { id } = await context.params;
    const parsed = adminProductUpdateSchema.parse(await request.json());

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({
        where: { id },
        include: { variants: true },
      });
      if (!existing) {
        throw new NotFoundError("Product not found");
      }

      await tx.product.update({
        where: { id },
        data: {
          ...(parsed.slug !== undefined ? { slug: parsed.slug } : {}),
          ...(parsed.sku !== undefined ? { sku: parsed.sku } : {}),
          ...(parsed.barcode !== undefined ? { barcode: parsed.barcode } : {}),
          ...(parsed.brand !== undefined ? { brand: parsed.brand } : {}),
          ...(parsed.categoryId !== undefined ? { categoryId: parsed.categoryId } : {}),
          ...(parsed.titleFr !== undefined ? { titleFr: parsed.titleFr } : {}),
          ...(parsed.titleAr !== undefined ? { titleAr: parsed.titleAr } : {}),
          ...(parsed.titleEn !== undefined ? { titleEn: parsed.titleEn } : {}),
          ...(parsed.descriptionFr !== undefined
            ? { descriptionFr: parsed.descriptionFr }
            : {}),
          ...(parsed.descriptionAr !== undefined
            ? { descriptionAr: parsed.descriptionAr }
            : {}),
          ...(parsed.descriptionEn !== undefined
            ? { descriptionEn: parsed.descriptionEn }
            : {}),
          ...(parsed.specsJson !== undefined ? { specsJson: parsed.specsJson } : {}),
          ...(parsed.tags !== undefined
            ? { tags: parsed.tags.map((t) => t.toLowerCase()) }
            : {}),
          ...(parsed.basePriceCentimes !== undefined
            ? { basePriceCentimes: parsed.basePriceCentimes }
            : {}),
          ...(parsed.compareAtPriceCentimes !== undefined
            ? { compareAtPriceCentimes: parsed.compareAtPriceCentimes }
            : {}),
          ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
          ...(parsed.isDeal !== undefined ? { isDeal: parsed.isDeal } : {}),
          ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
          ...(parsed.isArchived !== undefined ? { isArchived: parsed.isArchived } : {}),
        },
      });

      if (parsed.images) {
        const hasPrimary = parsed.images.some((img) => img.isPrimary);
        await tx.productImage.deleteMany({ where: { productId: id } });
        await tx.productImage.createMany({
          data: parsed.images.map((img, idx) => ({
            productId: id,
            url: img.url,
            alt: img.alt,
            sortOrder: img.sortOrder ?? idx,
            isPrimary: hasPrimary ? img.isPrimary : idx === 0,
          })),
        });
      }

      if (parsed.variants) {
        const existingById = new Map(existing.variants.map((v) => [v.id, v]));
        const hasDefault = parsed.variants.some((v) => v.isDefault);

        for (let idx = 0; idx < parsed.variants.length; idx += 1) {
          const v = parsed.variants[idx];
          if (!v) continue;
          const prev = v.id ? existingById.get(v.id) : undefined;

          if (prev) {
            const delta = v.stockQty - prev.stockQty;
            await tx.productVariant.update({
              where: { id: prev.id },
              data: {
                sku: v.sku,
                label: v.label,
                color: v.color ?? null,
                size: v.size ?? null,
                spec: v.spec ?? null,
                priceCentimes: v.priceCentimes,
                compareAtPriceCentimes: v.compareAtPriceCentimes ?? null,
                stockQty: v.stockQty,
                lowStockThreshold: v.lowStockThreshold,
                isDefault: hasDefault ? v.isDefault : idx === 0,
                isActive: v.isActive,
              },
            });

            if (delta !== 0) {
              await tx.inventoryMovement.create({
                data: {
                  variantId: prev.id,
                  delta,
                  reason: StockReason.ADMIN_ADJUST,
                  note: "Ajustement stock depuis /admin/products",
                  actorId: session.user.id,
                },
              });
            }
          } else {
            const createdVariant = await tx.productVariant.create({
              data: {
                productId: id,
                sku: v.sku,
                label: v.label,
                color: v.color ?? null,
                size: v.size ?? null,
                spec: v.spec ?? null,
                priceCentimes: v.priceCentimes,
                compareAtPriceCentimes: v.compareAtPriceCentimes ?? null,
                stockQty: v.stockQty,
                lowStockThreshold: v.lowStockThreshold,
                isDefault: hasDefault ? v.isDefault : idx === 0,
                isActive: v.isActive,
              },
            });
            if (v.stockQty > 0) {
              await tx.inventoryMovement.create({
                data: {
                  variantId: createdVariant.id,
                  delta: v.stockQty,
                  reason: StockReason.RESTOCK,
                  note: "Nouvelle variante ajoutée depuis /admin/products",
                  actorId: session.user.id,
                },
              });
            }
          }
        }
      }

      return tx.product.findUniqueOrThrow({
        where: { id },
        include: {
          category: { select: { id: true, nameFr: true, slug: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
          variants: { orderBy: [{ isDefault: "desc" }, { sku: "asc" }] },
        },
      });
    });

    return NextResponse.json(
      { product: { ...updated, ratingAvg: Number(updated.ratingAvg) } },
      { status: 200 },
    );
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAdmin();
    assertValidCsrf(request.headers, session.csrfToken);

    const { id } = await context.params;
    const archived = await prisma.product.update({
      where: { id },
      data: { isArchived: true, isActive: false },
      select: { id: true, isArchived: true },
    });

    return NextResponse.json({ archived }, { status: 200 });
  } catch (err: unknown) {
    return toErrorResponse(err);
  }
}
