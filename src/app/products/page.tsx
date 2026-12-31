import { Suspense } from "react";
import Link from "next/link";
import { PackageOpen } from "lucide-react";
import { getActiveCategories, queryCatalog } from "@/lib/catalog";
import { getDictionary, getRequestLocale, interpolate } from "@/lib/i18n";
import { catalogFilterSchema } from "@/lib/validation";
import { CatalogFilters } from "@/components/CatalogFilters";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const pick = (key: string): string | undefined => {
    const val = raw[key];
    return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
  };

  const parsed = catalogFilterSchema.safeParse({
    q: pick("q"),
    category: pick("category"),
    minPrice: pick("minPrice"),
    maxPrice: pick("maxPrice"),
    minRating: pick("minRating"),
    inStock: pick("inStock"),
    deals: pick("deals"),
    sort: pick("sort") ?? "popular",
    page: pick("page") ?? "1",
    pageSize: "12",
  });

  const filters = parsed.success
    ? parsed.data
    : {
        sort: "popular" as const,
        page: 1,
        pageSize: 12,
        inStock: false,
        deals: false,
      };

  const [locale, categories, result] = await Promise.all([
    getRequestLocale(),
    getActiveCategories(),
    queryCatalog(filters),
  ]);
  const dict = getDictionary(locale);

  const buildPageHref = (pageNum: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(raw)) {
      const value = typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined;
      if (value && k !== "page") params.set(k, value);
    }
    params.set("page", String(pageNum));
    return `/products?${params.toString()}`;
  };

  const navCategories = categories.map((cat) => ({
    id: cat.id,
    slug: cat.slug,
    nameFr: cat.nameFr,
    nameAr: cat.nameAr,
    nameEn: cat.nameEn,
  }));

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#D5D9D9] pb-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1111]">
            {filters.q
              ? `"${filters.q}"`
              : filters.deals
                ? dict.nav.deals
                : dict.catalog.title}
          </h1>
          <p className="text-xs text-[#565959]">
            {interpolate(dict.catalog.resultsCount, { count: result.total })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <Suspense
            fallback={
              <div className="h-96 animate-pulse rounded-md border border-[#D5D9D9] bg-white" />
            }
          >
            <CatalogFilters categories={navCategories} />
          </Suspense>
        </div>

        <div className="lg:col-span-9">
          {result.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-[#D5D9D9] bg-white px-4 py-20 text-center">
              <PackageOpen className="mb-3 h-10 w-10 text-[#D5D9D9]" />
              <h2 className="text-base font-bold text-[#0F1111]">
                {dict.catalog.noProductsTitle}
              </h2>
              <p className="mt-1 max-w-md text-xs text-[#565959]">
                {dict.catalog.noProductsDesc}
              </p>
              <Link
                href="/products"
                className="btn-secondary mt-5 rounded-md px-4 py-2 text-xs font-semibold"
              >
                {dict.catalog.clearFilters}
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {result.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {result.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3">
                  {result.page > 1 ? (
                    <Link
                      href={buildPageHref(result.page - 1)}
                      className="btn-secondary rounded-md px-4 py-2 text-xs font-semibold"
                    >
                      {dict.catalog.previous}
                    </Link>
                  ) : (
                    <span className="rounded-md border border-[#EAEDED] bg-white px-4 py-2 text-xs text-[#A6AAAA]">
                      {dict.catalog.previous}
                    </span>
                  )}

                  <span className="text-xs font-medium text-[#565959]">
                    {interpolate(dict.catalog.pageOf, {
                      page: result.page,
                      total: result.totalPages,
                    })}
                  </span>

                  {result.page < result.totalPages ? (
                    <Link
                      href={buildPageHref(result.page + 1)}
                      className="btn-secondary rounded-md px-4 py-2 text-xs font-semibold"
                    >
                      {dict.catalog.next}
                    </Link>
                  ) : (
                    <span className="rounded-md border border-[#EAEDED] bg-white px-4 py-2 text-xs text-[#A6AAAA]">
                      {dict.catalog.next}
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
