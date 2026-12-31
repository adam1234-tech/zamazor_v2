import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export interface ProductCardDTO {
  id: string;
  slug: string;
  sku: string;
  brand: string;
  titleFr: string;
  titleAr: string;
  titleEn: string;
  categorySlug: string;
  categoryNameFr: string;
  categoryNameAr: string;
  categoryNameEn: string;
  imageUrl: string;
  imageAlt: string;
  priceCentimes: number;
  compareAtPriceCentimes: number | null;
  ratingAvg: number;
  reviewCount: number;
  isFeatured: boolean;
  isDeal: boolean;
  totalStock: number;
  lowStockThreshold: number;
  defaultVariantId: string;
  defaultVariantLabel: string;
  soldCount: number;
}

function mapProductToCard(product: {
  id: string;
  slug: string;
  sku: string;
  brand: string;
  titleFr: string;
  titleAr: string;
  titleEn: string;
  basePriceCentimes: number;
  compareAtPriceCentimes: number | null;
  ratingAvg: Prisma.Decimal;
  reviewCount: number;
  isFeatured: boolean;
  isDeal: boolean;
  soldCount: number;
  category: { slug: string; nameFr: string; nameAr: string; nameEn: string };
  images: Array<{ url: string; alt: string }>;
  variants: Array<{
    id: string;
    label: string;
    priceCentimes: number;
    compareAtPriceCentimes: number | null;
    stockQty: number;
    lowStockThreshold: number;
    isDefault: boolean;
  }>;
}): ProductCardDTO {
  const defaultVariant =
    product.variants.find((v) => v.isDefault && v.stockQty > 0) ??
    product.variants.find((v) => v.stockQty > 0) ??
    product.variants[0];

  const totalStock = product.variants.reduce((acc, v) => acc + Math.max(0, v.stockQty), 0);

  return {
    id: product.id,
    slug: product.slug,
    sku: product.sku,
    brand: product.brand,
    titleFr: product.titleFr,
    titleAr: product.titleAr,
    titleEn: product.titleEn,
    categorySlug: product.category.slug,
    categoryNameFr: product.category.nameFr,
    categoryNameAr: product.category.nameAr,
    categoryNameEn: product.category.nameEn,
    imageUrl: product.images[0]?.url ?? "/products/placeholder.svg",
    imageAlt: product.images[0]?.alt ?? product.titleFr,
    priceCentimes: defaultVariant?.priceCentimes ?? product.basePriceCentimes,
    compareAtPriceCentimes:
      defaultVariant?.compareAtPriceCentimes ?? product.compareAtPriceCentimes,
    ratingAvg: Number(product.ratingAvg),
    reviewCount: product.reviewCount,
    isFeatured: product.isFeatured,
    isDeal: product.isDeal,
    totalStock,
    lowStockThreshold: defaultVariant?.lowStockThreshold ?? 5,
    defaultVariantId: defaultVariant?.id ?? "",
    defaultVariantLabel: defaultVariant?.label ?? "Standard",
    soldCount: product.soldCount,
  };
}

const cardInclude = {
  category: {
    select: { slug: true, nameFr: true, nameAr: true, nameEn: true },
  },
  images: {
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
    take: 1,
    select: { url: true, alt: true },
  },
  variants: {
    where: { isActive: true },
    orderBy: [{ isDefault: "desc" as const }, { priceCentimes: "asc" as const }],
    select: {
      id: true,
      label: true,
      priceCentimes: true,
      compareAtPriceCentimes: true,
      stockQty: true,
      lowStockThreshold: true,
      isDefault: true,
    },
  },
};

export async function getActiveCategories() {
  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { nameFr: "asc" }],
    include: {
      _count: {
        select: {
          products: {
            where: { isActive: true, isArchived: false },
          },
        },
      },
    },
  });
}

export async function getHomeMerchandising() {
  const [categories, bestSellersRaw, dealsRaw] = await Promise.all([
    getActiveCategories(),
    prisma.product.findMany({
      where: { isActive: true, isArchived: false },
      orderBy: [{ soldCount: "desc" }, { ratingAvg: "desc" }],
      take: 8,
      include: cardInclude,
    }),
    prisma.product.findMany({
      where: { isActive: true, isArchived: false, isDeal: true },
      orderBy: [{ isFeatured: "desc" }, { soldCount: "desc" }],
      take: 8,
      include: cardInclude,
    }),
  ]);

  return {
    categories,
    bestSellers: bestSellersRaw.map(mapProductToCard),
    deals: dealsRaw.map(mapProductToCard),
  };
}

export async function queryCatalog(params: {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: boolean;
  deals?: boolean;
  sort?: "popular" | "newest" | "price_asc" | "price_desc";
  page?: number;
  pageSize?: number;
}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, params.pageSize ?? 12));

  const where: Prisma.ProductWhereInput = {
    isActive: true,
    isArchived: false,
  };

  if (params.category && params.category !== "all") {
    where.category = { slug: params.category, isActive: true };
  }

  if (params.deals) {
    where.isDeal = true;
  }

  if (typeof params.minPrice === "number" || typeof params.maxPrice === "number") {
    where.basePriceCentimes = {
      ...(typeof params.minPrice === "number" ? { gte: params.minPrice } : {}),
      ...(typeof params.maxPrice === "number" ? { lte: params.maxPrice } : {}),
    };
  }

  if (typeof params.minRating === "number" && params.minRating > 0) {
    where.ratingAvg = { gte: params.minRating };
  }

  if (params.inStock) {
    where.variants = { some: { isActive: true, stockQty: { gt: 0 } } };
  }

  if (params.q && params.q.trim().length > 0) {
    const query = params.q.trim();
    where.OR = [
      { titleFr: { contains: query, mode: "insensitive" } },
      { titleAr: { contains: query, mode: "insensitive" } },
      { titleEn: { contains: query, mode: "insensitive" } },
      { brand: { contains: query, mode: "insensitive" } },
      { sku: { contains: query, mode: "insensitive" } },
      { tags: { has: query.toLowerCase() } },
      { category: { nameFr: { contains: query, mode: "insensitive" } } },
    ];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    params.sort === "price_asc"
      ? [{ basePriceCentimes: "asc" }, { id: "asc" }]
      : params.sort === "price_desc"
        ? [{ basePriceCentimes: "desc" }, { id: "asc" }]
        : params.sort === "newest"
          ? [{ createdAt: "desc" }, { id: "asc" }]
          : [{ soldCount: "desc" }, { ratingAvg: "desc" }, { id: "asc" }];

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: cardInclude,
    }),
  ]);

  return {
    items: items.map(mapProductToCard),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findFirst({
    where: { slug, isActive: true, isArchived: false },
    include: {
      category: true,
      images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
      variants: {
        where: { isActive: true },
        orderBy: [{ isDefault: "desc" }, { priceCentimes: "asc" }],
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
    },
  });

  if (!product) {
    return null;
  }

  const relatedRaw = await prisma.product.findMany({
    where: {
      categoryId: product.categoryId,
      id: { not: product.id },
      isActive: true,
      isArchived: false,
    },
    orderBy: { soldCount: "desc" },
    take: 4,
    include: cardInclude,
  });

  return {
    product,
    related: relatedRaw.map(mapProductToCard),
  };
}

export async function searchAutocomplete(query: string, categorySlug?: string) {
  const q = query.trim();
  if (q.length < 2) {
    return [];
  }

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      isArchived: false,
      ...(categorySlug && categorySlug !== "all"
        ? { category: { slug: categorySlug } }
        : {}),
      OR: [
        { titleFr: { contains: q, mode: "insensitive" } },
        { titleAr: { contains: q, mode: "insensitive" } },
        { titleEn: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
        { brand: { contains: q, mode: "insensitive" } },
        { tags: { has: q.toLowerCase() } },
      ],
    },
    take: 6,
    orderBy: { soldCount: "desc" },
    include: cardInclude,
  });

  return products.map(mapProductToCard);
}
