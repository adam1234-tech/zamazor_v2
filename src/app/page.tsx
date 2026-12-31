import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  MessageCircle,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { getHomeMerchandising } from "@/lib/catalog";
import { getDictionary, getRequestLocale, pickLocalized } from "@/lib/i18n";
import { ProductCard } from "@/components/ProductCard";
import { RecentlyViewedSection } from "@/components/RecentlyViewedSection";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [locale, data] = await Promise.all([
    getRequestLocale(),
    getHomeMerchandising(),
  ]);
  const dict = getDictionary(locale);

  return (
    <div className="pb-8">
      {/* Crisp White Merchandising Hero */}
      <section className="border-b border-[#D5D9D9] bg-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-8 px-4 py-10 lg:grid-cols-12 lg:py-14">
          <div className="space-y-4 lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#D5D9D9] bg-[#F7F8F8] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#565959]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#067D62]" />
              {dict.home.heroEyebrow}
            </p>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#0F1111] sm:text-4xl lg:text-5xl">
              {dict.home.heroTitle}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#565959] sm:text-base">
              {dict.home.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/products"
                className="btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold"
              >
                {dict.home.heroCtaPrimary}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
              <Link
                href="/products?deals=true"
                className="btn-secondary rounded-full px-6 py-3 text-sm font-semibold"
              >
                {dict.home.heroCtaSecondary}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#D5D9D9] bg-[#F7F8F8] p-3">
              {data.deals.slice(0, 4).map((item) => (
                <Link
                  key={item.id}
                  href={`/products/${item.slug}`}
                  className="group flex flex-col items-center rounded-md border border-[#EAEDED] bg-white p-2.5 text-center transition-shadow hover:shadow-sm"
                >
                  <div className="relative h-24 w-full">
                    <Image
                      src={item.imageUrl}
                      alt={pickLocalized(item, "title", locale)}
                      fill
                      sizes="180px"
                      className="object-contain"
                    />
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-xs font-medium text-[#0F1111] group-hover:text-[#007185]">
                    {pickLocalized(item, "title", locale)}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="mx-auto max-w-[1440px] px-4 py-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-3 rounded-md border border-[#D5D9D9] bg-white p-4">
            <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-[#067D62]" />
            <div>
              <h2 className="text-sm font-bold text-[#0F1111]">
                {dict.home.trustCodTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[#565959]">
                {dict.home.trustCodDesc}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-md border border-[#D5D9D9] bg-white p-4">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#007185]" />
            <div>
              <h2 className="text-sm font-bold text-[#0F1111]">
                {dict.home.trustShippingTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[#565959]">
                {dict.home.trustShippingDesc}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-md border border-[#D5D9D9] bg-white p-4">
            <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
            <div>
              <h2 className="text-sm font-bold text-[#0F1111]">
                {dict.home.trustWhatsappTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[#565959]">
                {dict.home.trustWhatsappDesc}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-md border border-[#D5D9D9] bg-white p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0F1111]" />
            <div>
              <h2 className="text-sm font-bold text-[#0F1111]">
                {dict.home.trustQualityTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[#565959]">
                {dict.home.trustQualityDesc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      <section className="mx-auto max-w-[1440px] px-4 py-4">
        <div className="mb-4 flex items-center justify-between border-b border-[#D5D9D9] pb-2">
          <h2 className="text-lg font-bold text-[#0F1111]">
            {dict.home.shopByCategory}
          </h2>
          <Link
            href="/products"
            className="text-xs font-semibold text-[#007185] hover:text-[#C7511F]"
          >
            {dict.common.viewAll}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {data.categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="group overflow-hidden rounded-md border border-[#D5D9D9] bg-white p-3 text-center transition-shadow hover:shadow-md"
            >
              <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded bg-[#F7F8F8]">
                <Image
                  src={cat.imageUrl}
                  alt={pickLocalized(cat, "name", locale)}
                  fill
                  sizes="(max-width: 640px) 45vw, 180px"
                  className="object-cover transition-transform duration-200 group-hover:scale-105"
                />
              </div>
              <p className="mt-2 text-xs font-bold text-[#0F1111] group-hover:text-[#007185]">
                {pickLocalized(cat, "name", locale)}
              </p>
              <p className="text-[11px] text-[#565959]">
                {cat._count.products} produits
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Best Sellers */}
      <section className="mx-auto max-w-[1440px] px-4 py-6">
        <div className="mb-4 flex items-center justify-between border-b border-[#D5D9D9] pb-2">
          <h2 className="text-lg font-bold text-[#0F1111]">
            {dict.home.bestSellersTitle}
          </h2>
          <Link
            href="/products?sort=popular"
            className="text-xs font-semibold text-[#007185] hover:text-[#C7511F]"
          >
            {dict.common.viewAll}
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {data.bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Featured Deals */}
      {data.deals.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 py-6">
          <div className="mb-4 flex items-center justify-between border-b border-[#D5D9D9] pb-2">
            <h2 className="text-lg font-bold text-[#0F1111]">
              {dict.home.dealsTitle}
            </h2>
            <Link
              href="/products?deals=true"
              className="text-xs font-semibold text-[#007185] hover:text-[#C7511F]"
            >
              {dict.common.viewAll}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {data.deals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed (client persisted) */}
      <RecentlyViewedSection />
    </div>
  );
}
