import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  AdminProductsClient,
  type AdminProductRow,
} from "@/components/AdminProductsClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const session = await getSession();
  if (!session || session.user.role !== Role.ADMIN) {
    redirect("/admin/login");
  }

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      orderBy: [{ isArchived: "asc" }, { updatedAt: "desc" }],
      include: {
        category: { select: { id: true, nameFr: true, slug: true } },
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        variants: { orderBy: [{ isDefault: "desc" }, { sku: "asc" }] },
      },
    }),
    prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, nameFr: true, slug: true },
    }),
  ]);

  const rows: AdminProductRow[] = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    barcode: p.barcode,
    brand: p.brand,
    categoryId: p.categoryId,
    titleFr: p.titleFr,
    titleAr: p.titleAr,
    titleEn: p.titleEn,
    descriptionFr: p.descriptionFr,
    descriptionAr: p.descriptionAr,
    descriptionEn: p.descriptionEn,
    tags: p.tags,
    specs: Array.isArray(p.specsJson)
      ? (p.specsJson as Array<{ label: string; value: string }>)
      : [],
    basePriceCentimes: p.basePriceCentimes,
    compareAtPriceCentimes: p.compareAtPriceCentimes,
    isFeatured: p.isFeatured,
    isDeal: p.isDeal,
    isActive: p.isActive,
    isArchived: p.isArchived,
    category: p.category,
    images: p.images.map((img) => ({
      url: img.url,
      alt: img.alt,
      sortOrder: img.sortOrder,
      isPrimary: img.isPrimary,
    })),
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      label: v.label,
      color: v.color,
      size: v.size,
      spec: v.spec,
      priceCentimes: v.priceCentimes,
      compareAtPriceCentimes: v.compareAtPriceCentimes,
      stockQty: v.stockQty,
      lowStockThreshold: v.lowStockThreshold,
      isDefault: v.isDefault,
      isActive: v.isActive,
    })),
  }));

  return <AdminProductsClient initialProducts={rows} categories={categories} />;
}
