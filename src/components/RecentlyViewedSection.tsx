"use client";

import { useStore } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";

export function RecentlyViewedSection() {
  const { hydrated, recentlyViewed, dict } = useStore();

  if (!hydrated || recentlyViewed.length === 0) {
    return null;
  }

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-6">
      <div className="mb-4 flex items-center justify-between border-b border-[#D5D9D9] pb-2">
        <h2 className="text-lg font-bold text-[#0F1111]">
          {dict.home.recentlyViewedTitle}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {recentlyViewed.slice(0, 4).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
