import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/catalog";
import { getDictionary, getRequestLocale } from "@/lib/i18n";
import { PUBLIC_CONFIG } from "@/lib/env";
import { formatMadPlain } from "@/lib/money";
import {
  ProductDetailClient,
  type ProductDetailDTO,
} from "@/components/ProductDetailClient";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductBySlug(slug);
  if (!data) {
    return { title: "Produit introuvable" };
  }
  const { product } = data;
  const primaryImage = product.images[0]?.url ?? "/products/placeholder.svg";
  return {
    title: product.titleFr,
    description: product.descriptionFr.slice(0, 160),
    openGraph: {
      title: `${product.titleFr} | Zamazor`,
      description: product.descriptionFr.slice(0, 160),
      images: [{ url: primaryImage, alt: product.titleFr }],
    },
    twitter: {
      card: "summary_large_image",
      title: product.titleFr,
      description: product.descriptionFr.slice(0, 160),
    },
  };
}

function parseSpecs(raw: unknown): Array<{ label: string; value: string }> {
  if (!Array.isArray(raw)) return [];
  const specs: Array<{ label: string; value: string }> = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === "object" &&
      "label" in item &&
      "value" in item &&
      typeof item.label === "string" &&
      typeof item.value === "string"
    ) {
      specs.push({ label: item.label, value: item.value });
    }
  }
  return specs;
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [{ slug }, locale] = await Promise.all([params, getRequestLocale()]);
  const data = await getProductBySlug(slug);
  if (!data) {
    notFound();
  }

  const dict = getDictionary(locale);
  const { product, related } = data;

  const detailDto: ProductDetailDTO = {
    id: product.id,
    slug: product.slug,
    sku: product.sku,
    brand: product.brand,
    titleFr: product.titleFr,
    titleAr: product.titleAr,
    titleEn: product.titleEn,
    descriptionFr: product.descriptionFr,
    descriptionAr: product.descriptionAr,
    descriptionEn: product.descriptionEn,
    specs: parseSpecs(product.specsJson),
    ratingAvg: Number(product.ratingAvg),
    reviewCount: product.reviewCount,
    category: {
      slug: product.category.slug,
      nameFr: product.category.nameFr,
      nameAr: product.category.nameAr,
      nameEn: product.category.nameEn,
    },
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      alt: img.alt,
    })),
    variants: product.variants.map((v) => ({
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
    })),
    reviews: product.reviews.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      rating: r.rating,
      title: r.title,
      body: r.body,
      isVerified: r.isVerified,
      createdAt: r.createdAt.toISOString(),
    })),
  };

  const defaultVariant =
    product.variants.find((v) => v.isDefault) ?? product.variants[0];
  const totalStock = product.variants.reduce(
    (sum, v) => sum + Math.max(0, v.stockQty),
    0,
  );

  const cardSnapshot = {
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

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.titleFr,
    description: product.descriptionFr,
    sku: product.sku,
    brand: { "@type": "Brand", name: product.brand },
    image: product.images.map(
      (img) => `${PUBLIC_CONFIG.appUrl.replace(/\/+$/, "")}${img.url}`,
    ),
    offers: {
      "@type": "Offer",
      priceCurrency: "MAD",
      price: formatMadPlain(cardSnapshot.priceCentimes),
      availability:
        totalStock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: `${PUBLIC_CONFIG.appUrl.replace(/\/+$/, "")}/products/${product.slug}`,
    },
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(product.ratingAvg),
            reviewCount: product.reviewCount,
          },
        }
      : {}),
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <ProductDetailClient product={detailDto} cardSnapshot={cardSnapshot} />

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 border-b border-[#D5D9D9] pb-2 text-lg font-bold text-[#0F1111]">
            {dict.product.relatedProducts}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
