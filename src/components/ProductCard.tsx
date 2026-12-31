"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingCart } from "lucide-react";
import type { ProductCardDTO } from "@/lib/catalog";
import { calculateDiscountPercentOff, formatMad } from "@/lib/money";
import { pickLocalized } from "@/lib/i18n/client";
import { useStore } from "@/components/StoreProvider";
import { RatingStars } from "@/components/RatingStars";
import { StockBadge } from "@/components/StockBadge";

export function ProductCard({ product }: { product: ProductCardDTO }) {
  const { locale, dict, addToCart, toggleWishlist, isWishlisted, hydrated } =
    useStore();

  const title = pickLocalized(product, "title", locale);
  const categoryName = pickLocalized(product, "categoryName", locale);
  const percentOff = calculateDiscountPercentOff(
    product.priceCentimes,
    product.compareAtPriceCentimes,
  );
  const saved = hydrated && isWishlisted(product.id);
  const outOfStock = product.totalStock <= 0;

  return (
    <article className="group relative flex h-full flex-col rounded-md border border-[#D5D9D9] bg-white p-3 transition-shadow hover:shadow-md">
      <div className="relative aspect-square w-full overflow-hidden rounded bg-[#F7F8F8]">
        <Link href={`/products/${product.slug}`} className="block h-full w-full">
          <Image
            src={product.imageUrl}
            alt={title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-contain p-2 transition-transform duration-200 group-hover:scale-[1.03]"
          />
        </Link>

        {percentOff !== null && (
          <span className="absolute start-2 top-2 rounded-sm bg-[#CC0C39] px-1.5 py-0.5 text-[11px] font-bold text-white">
            -{percentOff}%
          </span>
        )}

        <button
          type="button"
          onClick={() => void toggleWishlist(product.id)}
          aria-label={dict.common.wishlist}
          className="absolute end-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border border-[#D5D9D9] bg-white/95 text-[#565959] shadow-sm transition-colors hover:border-[#0F1111] hover:text-[#CC0C39]"
        >
          <Heart
            className={`h-4 w-4 ${saved ? "fill-[#CC0C39] text-[#CC0C39]" : ""}`}
          />
        </button>
      </div>

      <div className="mt-3 flex flex-1 flex-col">
        <Link
          href={`/category/${product.categorySlug}`}
          className="text-[11px] font-medium uppercase tracking-wide text-[#565959] hover:text-[#007185]"
        >
          {categoryName}
        </Link>

        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-[#0F1111] hover:text-[#C7511F]"
        >
          {title}
        </Link>

        <div className="mt-1.5">
          <RatingStars rating={product.ratingAvg} count={product.reviewCount} />
        </div>

        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <span className="text-lg font-bold text-[#0F1111]">
            {formatMad(product.priceCentimes, locale)}
          </span>
          {product.compareAtPriceCentimes &&
            product.compareAtPriceCentimes > product.priceCentimes && (
              <span className="text-xs text-[#565959] line-through">
                {formatMad(product.compareAtPriceCentimes, locale)}
              </span>
            )}
        </div>

        <div className="mt-2">
          <StockBadge
            stockQty={product.totalStock}
            lowStockThreshold={product.lowStockThreshold}
            dict={dict}
          />
        </div>

        <button
          type="button"
          disabled={outOfStock || !product.defaultVariantId}
          onClick={() =>
            addToCart({
              variantId: product.defaultVariantId,
              productId: product.id,
              slug: product.slug,
              sku: product.sku,
              title,
              variantLabel: product.defaultVariantLabel,
              imageUrl: product.imageUrl,
              unitPriceCentimes: product.priceCentimes,
              stockQty: product.totalStock,
            })
          }
          className="btn-primary mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold"
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          {outOfStock ? dict.common.outOfStock : dict.common.quickAdd}
        </button>
      </div>
    </article>
  );
}
