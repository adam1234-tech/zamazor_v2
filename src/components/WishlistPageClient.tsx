"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import type { ProductCardDTO } from "@/lib/catalog";
import { useStore } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";

export function WishlistPageClient({
  allProducts,
}: {
  allProducts: ProductCardDTO[];
}) {
  const { hydrated, wishlistIds, dict } = useStore();

  const savedProducts = hydrated
    ? allProducts.filter((product) => wishlistIds.includes(product.id))
    : [];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8">
      <div className="mb-6 flex items-center justify-between border-b border-[#D5D9D9] pb-3">
        <div className="flex items-center gap-2">
          <Heart className="h-5 w-5 text-[#CC0C39]" />
          <h1 className="text-2xl font-bold text-[#0F1111]">
            {dict.common.wishlist} ({hydrated ? savedProducts.length : 0})
          </h1>
        </div>
        <Link
          href="/products"
          className="text-sm font-medium text-[#007185] hover:text-[#C7511F]"
        >
          {dict.nav.catalog}
        </Link>
      </div>

      {!hydrated ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-md border border-[#D5D9D9] bg-white"
            />
          ))}
        </div>
      ) : savedProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-[#D5D9D9] bg-white px-4 py-16 text-center">
          <Heart className="mb-3 h-10 w-10 text-[#D5D9D9]" />
          <p className="text-base font-bold text-[#0F1111]">
            {dict.account.noWishlist}
          </p>
          <Link
            href="/products"
            className="btn-primary mt-5 rounded-full px-6 py-2.5 text-sm font-bold"
          >
            {dict.home.heroCtaPrimary}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
