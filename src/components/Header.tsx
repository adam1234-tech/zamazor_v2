"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Globe,
  Heart,
  PackageSearch,
  Search,
  ShieldCheck,
  ShoppingCart,
  Truck,
  User,
} from "lucide-react";
import type { ProductCardDTO } from "@/lib/catalog";
import { formatMad } from "@/lib/money";
import { pickLocalized, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n/client";
import { useStore } from "@/components/StoreProvider";

export interface NavCategory {
  id: string;
  slug: string;
  nameFr: string;
  nameAr: string;
  nameEn: string;
}

const LOCALE_LABELS: Record<Locale, string> = {
  fr: "FR",
  ar: "AR",
  en: "EN",
};

export function Header({ categories }: { categories: NavCategory[] }) {
  const router = useRouter();
  const {
    hydrated,
    locale,
    dict,
    setLocale,
    user,
    cartCount,
    openCart,
    wishlistIds,
  } = useStore();

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [suggestions, setSuggestions] = useState<ProductCardDTO[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const params = new URLSearchParams({ q: trimmed });
        if (selectedCategory !== "all") {
          params.set("category", selectedCategory);
        }
        const res = await fetch(`/api/search?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error("Search failed");
        }
        const data = (await res.json()) as { results: ProductCardDTO[] };
        setSuggestions(data.results);
        setShowDropdown(true);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        console.error("[Header autocomplete]", err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, selectedCategory]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim().length > 0) params.set("q", query.trim());
    if (selectedCategory !== "all") params.set("category", selectedCategory);
    setShowDropdown(false);
    const qs = params.toString();
    router.push(qs ? `/products?${qs}` : "/products");
  };

  return (
    <header className="no-print sticky top-0 z-40 w-full border-b border-[#D5D9D9] bg-white shadow-xs">
      {/* Main white Amazon-style top bar */}
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 py-2.5 lg:flex-nowrap lg:gap-4">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-md py-1 pe-1"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#0F1111] text-sm font-black tracking-tight text-[#FFD814]">
            Z
          </span>
          <div className="leading-none">
            <span className="block text-lg font-extrabold tracking-tight text-[#0F1111]">
              {dict.common.brand}
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-widest text-[#565959]">
              .ma
            </span>
          </div>
        </Link>

        {/* Debounced Search Bar */}
        <div
          ref={searchContainerRef}
          className="relative order-3 w-full lg:order-2 lg:flex-1"
        >
          <form
            onSubmit={handleSubmit}
            className="flex h-10 w-full overflow-hidden rounded-md border border-[#D5D9D9] bg-white focus-within:border-[#007185] focus-within:ring-2 focus-within:ring-[#007185]/20"
          >
            <select
              aria-label={dict.common.allCategories}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="hidden h-full max-w-[160px] border-e border-[#D5D9D9] bg-[#F7F8F8] px-2.5 text-xs font-medium text-[#0F1111] sm:block"
            >
              <option value="all">{dict.common.allCategories}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {pickLocalized(cat, "name", locale)}
                </option>
              ))}
            </select>

            <input
              type="search"
              value={query}
              onFocus={() => {
                if (suggestions.length > 0) setShowDropdown(true);
              }}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.common.searchPlaceholder}
              className="h-full min-w-0 flex-1 bg-white px-3 text-sm text-[#0F1111] placeholder:text-[#565959] focus:outline-none"
            />

            <button
              type="submit"
              aria-label={dict.common.search}
              className="btn-primary flex h-full items-center justify-center border-0 border-s border-[#FCD200] px-4"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Live Autocomplete Panel */}
          {showDropdown && query.trim().length >= 2 && (
            <div className="absolute start-0 end-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-[#D5D9D9] bg-white shadow-lg">
              {isSearching ? (
                <div className="px-4 py-3 text-xs text-[#565959]">
                  {dict.common.loading}
                </div>
              ) : suggestions.length === 0 ? (
                <div className="px-4 py-3 text-xs text-[#565959]">
                  {dict.catalog.noProductsTitle}
                </div>
              ) : (
                <ul className="divide-y divide-[#EAEDED]">
                  {suggestions.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setShowDropdown(false)}
                        className="flex items-center gap-3 px-3 py-2 hover:bg-[#F7F8F8]"
                      >
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded border border-[#EAEDED] bg-white">
                          <Image
                            src={item.imageUrl}
                            alt={pickLocalized(item, "title", locale)}
                            fill
                            sizes="40px"
                            className="object-contain p-0.5"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[#0F1111]">
                            {pickLocalized(item, "title", locale)}
                          </p>
                          <p className="text-[11px] text-[#565959]">
                            {item.brand} · {item.sku}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-bold text-[#0F1111]">
                          {formatMad(item.priceCentimes, locale)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="order-2 ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2.5 lg:order-3">
          {/* Locale Switcher */}
          <div
            className="inline-flex items-center gap-1 rounded-md border border-[#D5D9D9] bg-[#F7F8F8] px-1.5 py-1"
            aria-label="Language"
          >
            <Globe className="h-3.5 w-3.5 text-[#565959]" />
            {SUPPORTED_LOCALES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => void setLocale(code)}
                className={`rounded px-1.5 py-0.5 text-[11px] font-bold transition-colors ${
                  locale === code
                    ? "bg-[#0F1111] text-white"
                    : "text-[#565959] hover:text-[#0F1111]"
                }`}
              >
                {LOCALE_LABELS[code]}
              </button>
            ))}
          </div>

          {/* Track Order */}
          <Link
            href="/orders"
            className="hidden items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-[#0F1111] hover:bg-[#F7F8F8] md:inline-flex"
          >
            <PackageSearch className="h-4 w-4 text-[#565959]" />
            <span>{dict.common.trackOrder}</span>
          </Link>

          {/* Account */}
          <Link
            href={user?.role === "ADMIN" ? "/admin" : "/account"}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-[#0F1111] hover:bg-[#F7F8F8]"
          >
            <User className="h-4 w-4 text-[#565959]" />
            <span className="hidden sm:inline">
              {user ? user.fullName.split(" ")[0] : dict.common.account}
            </span>
          </Link>

          {/* Wishlist */}
          <Link
            href="/wishlist"
            aria-label={dict.common.wishlist}
            className="relative inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-[#0F1111] hover:bg-[#F7F8F8]"
          >
            <Heart className="h-4 w-4 text-[#565959]" />
            {hydrated && wishlistIds.length > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0F1111] px-1 text-[10px] font-bold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          {/* Cart Button */}
          <button
            type="button"
            onClick={openCart}
            aria-label={dict.common.cart}
            className="relative inline-flex items-center gap-1.5 rounded-md border border-[#D5D9D9] bg-white px-2.5 py-1.5 text-xs font-bold text-[#0F1111] hover:bg-[#F7F8F8]"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">{dict.common.cart}</span>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#FFD814] px-1.5 text-[11px] font-extrabold text-[#0F1111]">
              {hydrated ? cartCount : 0}
            </span>
          </button>
        </div>
      </div>

      {/* Sub-navigation bar */}
      <div className="border-t border-[#EAEDED] bg-[#F7F8F8]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 overflow-x-auto px-4 py-1.5 text-xs">
          <nav className="flex shrink-0 items-center gap-4 font-medium text-[#0F1111]">
            <Link href="/products" className="hover:text-[#007185]">
              {dict.nav.catalog}
            </Link>
            <Link href="/products?deals=true" className="hover:text-[#007185]">
              {dict.nav.deals}
            </Link>
            <Link href="/products?sort=popular" className="hover:text-[#007185]">
              {dict.nav.bestSellers}
            </Link>
            <span className="hidden h-3 w-px bg-[#D5D9D9] sm:inline-block" />
            {categories.slice(0, 5).map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className="hidden whitespace-nowrap text-[#565959] hover:text-[#0F1111] md:inline-block"
              >
                {pickLocalized(cat, "name", locale)}
              </Link>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-4 text-[11px] font-semibold text-[#565959] lg:flex">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#067D62]" />
              {dict.nav.codBanner}
            </span>
            <span className="inline-flex items-center gap-1">
              <Truck className="h-3.5 w-3.5 text-[#007185]" />
              {dict.nav.freeShippingBanner}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
