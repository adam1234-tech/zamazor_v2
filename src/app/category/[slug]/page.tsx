import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PackageOpen } from "lucide-react";
import { prisma } from "@/lib/db";
import { getActiveCategories, queryCatalog } from "@/lib/catalog";
import {
  getDictionary,
  getRequestLocale,
  interpolate,
  pickLocalized,
} from "@/lib/i18n";
import { catalogFilterSchema } from "@/lib/validation";
import { CatalogFilters } from "@/components/CatalogFilters";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = await prisma.category.findFirst({
    where: { slug, isActive: true },
    select: { nameFr: true, descriptionFr: true },
  });
  if (!cat) {
    return { title: "Catégorie introuvable" };
  }
  return {
    title: cat.nameFr,
    description: cat.descriptionFr,
    openGraph: {
      title: `${cat.nameFr} | Zamazor Maroc`,
      description: cat.descriptionFr,
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ slug }, raw, locale, categories] = await Promise.all([
    params,
    searchParams,
    getRequestLocale(),
    getActiveCategories(),
  ]);

  const category = categories.find((c) => c.slug === slug);
  if (!category) {
    notFound();
  }

  const pick = (key: string): string | undefined => {
    const val = raw[key];
    return typeof val === "string" ? val : Array.isArray(val) ? val[0] : undefined;
  };

  const parsed = catalogFilterSchema.safeParse({
    q: pick("q"),
    category: slug,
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
    ? { ...parsed.data, category: slug }
    : {
        category: slug,
        sort: "popular" as const,
        page: 1,
        pageSize: 12,
        inStock: false,
        deals: false,
      };

  const result = await queryCatalog(filters);
  const dict = getDictionary(locale);

  const navCategories = categories.map((cat) => ({
    id: cat.id,
    slug: cat.slug,
    nameFr: cat.nameFr,
    nameAr: cat.nameAr,
    nameEn: cat.nameEn,
  }));

  const buildPageHref = (pageNum: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(raw)) {
      const value = typeof v === "string" ? v : Array.isArray(v) ? v[0] : undefined;
      if (value && k !== "page") next.set(k, value);
    }
    next.set("page", String(pageNum));
    return `/category/${slug}?${next.toString()}`;
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6">
      <nav aria-label="Breadcrumb" className="mb-3 text-xs text-[#565959]">
        <Link href="/" className="hover:text-[#007185]">
          {dict.nav.home}
        </Link>{" "}
        /{" "}
        <Link href="/products" className="hover:text-[#007185]">
          {dict.nav.catalog}
        </Link>{" "}
        / <span className="font-medium text-[#0F1111]">{pickLocalized(category, "name", locale)}</span>
      </nav>

      <div className="mb-5 border-b border-[#D5D9D9] pb-3">
        <h1 className="text-2xl font-bold text-[#0F1111]">
          {pickLocalized(category, "name", locale)}
        </h1>
        <p className="mt-1 text-sm text-[#565959]">
          {pickLocalized(category, "description", locale)}
        </p>
        <p className="mt-1 text-xs font-medium text-[#565959]">
          {interpolate(dict.catalog.resultsCount, { count: result.total })}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <Suspense
            fallback={
              <div className="h-80 animate-pulse rounded-md border border-[#D5D9D9] bg-white" />
            }
          >
            <CatalogFilters categories={navCategories} lockedCategorySlug={slug} />
          </Suspense>
        </div>

        <div className="lg:col-span-9">
          {result.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-md border border-[#D5D9D9] bg-white px-4 py-20 text-center">
              <PackageOpen className="mb-3 h-10 w-10 text-[#D5D9D9]" />
              <h2 className="text-base font-bold text-[#0F1111]">
                {dict.catalog.noProductsTitle}
              </h2>
              <Link
                href={`/category/${slug}`}
                className="btn-secondary mt-4 rounded-md px-4 py-2 text-xs font-semibold"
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
                  {result.page > 1 && (
                    <Link
                      href={buildPageHref(result.page - 1)}
                      className="btn-secondary rounded-md px-4 py-2 text-xs font-semibold"
                    >
                      {dict.catalog.previous}
                    </Link>
                  )}
                  <span className="text-xs font-medium text-[#565959]">
                    {interpolate(dict.catalog.pageOf, {
                      page: result.page,
                      total: result.totalPages,
                    })}
                  </span>
                  {result.page < result.totalPages && (
                    <Link
                      href={buildPageHref(result.page + 1)}
                      className="btn-secondary rounded-md px-4 py-2 text-xs font-semibold"
                    >
                      {dict.catalog.next}
                    </Link>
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
