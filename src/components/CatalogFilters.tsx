"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter, RotateCcw } from "lucide-react";
import { pickLocalized } from "@/lib/i18n/client";
import { useStore } from "@/components/StoreProvider";
import type { NavCategory } from "@/components/Header";

export function CatalogFilters({
  categories,
  lockedCategorySlug,
}: {
  categories: NavCategory[];
  lockedCategorySlug?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { dict, locale } = useStore();

  const currentCategory = lockedCategorySlug ?? searchParams.get("category") ?? "all";
  const currentMinDh = searchParams.get("minPrice")
    ? String(Math.floor(Number.parseInt(searchParams.get("minPrice") ?? "0", 10) / 100))
    : "";
  const currentMaxDh = searchParams.get("maxPrice")
    ? String(Math.floor(Number.parseInt(searchParams.get("maxPrice") ?? "0", 10) / 100))
    : "";
  const currentRating = searchParams.get("minRating") ?? "";
  const currentInStock = searchParams.get("inStock") === "true";
  const currentSort = searchParams.get("sort") ?? "popular";

  const [minDh, setMinDh] = useState(currentMinDh);
  const [maxDh, setMaxDh] = useState(currentMaxDh);

  const pushParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "" || value === "all") {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    next.set("page", "1");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };

  const applyPrice = (event: React.FormEvent) => {
    event.preventDefault();
    const minParsed = Number.parseInt(minDh, 10);
    const maxParsed = Number.parseInt(maxDh, 10);
    pushParams({
      minPrice:
        Number.isInteger(minParsed) && minParsed >= 0 ? String(minParsed * 100) : null,
      maxPrice:
        Number.isInteger(maxParsed) && maxParsed > 0 ? String(maxParsed * 100) : null,
    });
  };

  const handleReset = () => {
    setMinDh("");
    setMaxDh("");
    router.push(lockedCategorySlug ? `/category/${lockedCategorySlug}` : "/products");
  };

  return (
    <aside className="rounded-md border border-[#D5D9D9] bg-white p-4">
      <div className="flex items-center justify-between border-b border-[#EAEDED] pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F1111]">
          <Filter className="h-4 w-4" />
          <span>{dict.catalog.filters}</span>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#007185] hover:text-[#C7511F]"
        >
          <RotateCcw className="h-3 w-3" />
          {dict.catalog.clearFilters}
        </button>
      </div>

      {/* Category filter (only shown on /products) */}
      {!lockedCategorySlug && (
        <div className="border-b border-[#EAEDED] py-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#0F1111]">
            {dict.catalog.category}
          </h3>
          <ul className="space-y-1.5 text-sm">
            <li>
              <button
                type="button"
                onClick={() => pushParams({ category: null })}
                className={`w-full rounded px-2 py-1 text-start text-xs ${
                  currentCategory === "all"
                    ? "bg-[#EAEDED] font-bold text-[#0F1111]"
                    : "text-[#565959] hover:bg-[#F7F8F8]"
                }`}
              >
                {dict.common.allCategories}
              </button>
            </li>
            {categories.map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => pushParams({ category: cat.slug })}
                  className={`w-full rounded px-2 py-1 text-start text-xs ${
                    currentCategory === cat.slug
                      ? "bg-[#EAEDED] font-bold text-[#0F1111]"
                      : "text-[#565959] hover:bg-[#F7F8F8]"
                  }`}
                >
                  {pickLocalized(cat, "name", locale)}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Price Range */}
      <form onSubmit={applyPrice} className="border-b border-[#EAEDED] py-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#0F1111]">
          {dict.catalog.priceRange}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minDh}
            onChange={(e) => setMinDh(e.target.value)}
            placeholder={dict.catalog.minPrice}
            className="rounded border border-[#D5D9D9] bg-white px-2 py-1.5 text-xs text-[#0F1111]"
          />
          <input
            type="number"
            min={0}
            value={maxDh}
            onChange={(e) => setMaxDh(e.target.value)}
            placeholder={dict.catalog.maxPrice}
            className="rounded border border-[#D5D9D9] bg-white px-2 py-1.5 text-xs text-[#0F1111]"
          />
        </div>
        <button
          type="submit"
          className="btn-secondary mt-2 w-full rounded py-1.5 text-xs"
        >
          OK
        </button>
      </form>

      {/* Rating filter */}
      <div className="border-b border-[#EAEDED] py-4">
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#0F1111]">
          {dict.catalog.rating}
        </h3>
        <div className="space-y-1">
          {["4.5", "4", "3"].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() =>
                pushParams({ minRating: currentRating === rating ? null : rating })
              }
              className={`flex w-full items-center justify-between rounded px-2 py-1 text-xs ${
                currentRating === rating
                  ? "bg-[#EAEDED] font-bold text-[#0F1111]"
                  : "text-[#565959] hover:bg-[#F7F8F8]"
              }`}
            >
              <span>★ {rating}+</span>
            </button>
          ))}
        </div>
      </div>

      {/* In Stock Toggle */}
      <div className="border-b border-[#EAEDED] py-4">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#0F1111]">
          <input
            type="checkbox"
            checked={currentInStock}
            onChange={(e) =>
              pushParams({ inStock: e.target.checked ? "true" : null })
            }
            className="h-4 w-4 accent-[#0F1111]"
          />
          {dict.catalog.inStockOnly}
        </label>
      </div>

      {/* Sort */}
      <div className="pt-4">
        <label
          htmlFor="catalog-sort-select"
          className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#0F1111]"
        >
          {dict.catalog.sortBy}
        </label>
        <select
          id="catalog-sort-select"
          value={currentSort}
          onChange={(e) => pushParams({ sort: e.target.value })}
          className="w-full rounded border border-[#D5D9D9] bg-white px-2.5 py-2 text-xs font-medium text-[#0F1111]"
        >
          <option value="popular">{dict.catalog.sortPopular}</option>
          <option value="newest">{dict.catalog.sortNewest}</option>
          <option value="price_asc">{dict.catalog.sortPriceAsc}</option>
          <option value="price_desc">{dict.catalog.sortPriceDesc}</option>
        </select>
      </div>
    </aside>
  );
}
