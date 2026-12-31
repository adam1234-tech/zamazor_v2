"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Truck,
  ZoomIn,
} from "lucide-react";
import type { ProductCardDTO } from "@/lib/catalog";
import { calculateDiscountPercentOff, formatMad } from "@/lib/money";
import { pickLocalized } from "@/lib/i18n/client";
import { PUBLIC_CONFIG } from "@/lib/env";
import { buildProductQuickBuyWhatsAppUrl } from "@/lib/whatsapp";
import { useStore } from "@/components/StoreProvider";
import { RatingStars } from "@/components/RatingStars";
import { StockBadge } from "@/components/StockBadge";

export interface ProductDetailDTO {
  id: string;
  slug: string;
  sku: string;
  brand: string;
  titleFr: string;
  titleAr: string;
  titleEn: string;
  descriptionFr: string;
  descriptionAr: string;
  descriptionEn: string;
  specs: Array<{ label: string; value: string }>;
  ratingAvg: number;
  reviewCount: number;
  category: {
    slug: string;
    nameFr: string;
    nameAr: string;
    nameEn: string;
  };
  images: Array<{ id: string; url: string; alt: string }>;
  variants: Array<{
    id: string;
    sku: string;
    label: string;
    color: string | null;
    size: string | null;
    spec: string | null;
    priceCentimes: number;
    compareAtPriceCentimes: number | null;
    stockQty: number;
    lowStockThreshold: number;
    isDefault: boolean;
  }>;
  reviews: Array<{
    id: string;
    authorName: string;
    rating: number;
    title: string;
    body: string;
    isVerified: boolean;
    createdAt: string;
  }>;
}

export function ProductDetailClient({
  product,
  cardSnapshot,
}: {
  product: ProductDetailDTO;
  cardSnapshot: ProductCardDTO;
}) {
  const {
    locale,
    dict,
    addToCart,
    toggleWishlist,
    isWishlisted,
    recordRecentlyViewed,
    hydrated,
    notify,
  } = useStore();

  const initialVariant =
    product.variants.find((v) => v.isDefault && v.stockQty > 0) ??
    product.variants.find((v) => v.stockQty > 0) ??
    product.variants[0];

  const [selectedVariantId, setSelectedVariantId] = useState(
    initialVariant?.id ?? "",
  );
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [quantity, setQuantity] = useState(1);

  // Review submission state
  const [reviews, setReviews] = useState(product.reviews);
  const [ratingAvg, setRatingAvg] = useState(product.ratingAvg);
  const [reviewCount, setReviewCount] = useState(product.reviewCount);
  const [reviewAuthor, setReviewAuthor] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    recordRecentlyViewed(cardSnapshot);
  }, [cardSnapshot, recordRecentlyViewed]);

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const activeImage =
    product.images[selectedImageIdx] ??
    product.images[0] ?? {
      id: "fallback",
      url: "/products/placeholder.svg",
      alt: product.titleFr,
    };

  const title = pickLocalized(product, "title", locale);
  const description = pickLocalized(product, "description", locale);
  const categoryName = pickLocalized(product.category, "name", locale);
  const saved = hydrated && isWishlisted(product.id);
  const outOfStock = !activeVariant || activeVariant.stockQty <= 0;

  const discountPct = activeVariant
    ? calculateDiscountPercentOff(
        activeVariant.priceCentimes,
        activeVariant.compareAtPriceCentimes,
      )
    : null;

  const productUrl = `${PUBLIC_CONFIG.appUrl.replace(/\/+$/, "")}/products/${product.slug}`;
  const whatsappQuickBuyUrl =
    activeVariant && PUBLIC_CONFIG.whatsappMerchantNumber
      ? buildProductQuickBuyWhatsAppUrl({
          merchantNumber: PUBLIC_CONFIG.whatsappMerchantNumber,
          productTitle: title,
          variantLabel: activeVariant.label,
          sku: activeVariant.sku,
          quantity,
          unitPriceCentimes: activeVariant.priceCentimes,
          productUrl,
          locale,
        })
      : null;

  const handleReviewSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          authorName: reviewAuthor,
          rating: reviewRating,
          title: reviewTitle,
          body: reviewBody,
        }),
      });
      const payload = (await res.json()) as {
        review?: ProductDetailDTO["reviews"][number];
        ratingAvg?: number;
        reviewCount?: number;
        error?: { message?: string };
      };
      if (!res.ok || !payload.review) {
        notify(payload.error?.message ?? "Erreur lors de l'envoi de l'avis.", "error");
        return;
      }
      setReviews((prev) => [payload.review!, ...prev]);
      if (typeof payload.ratingAvg === "number") setRatingAvg(payload.ratingAvg);
      if (typeof payload.reviewCount === "number") setReviewCount(payload.reviewCount);
      setReviewAuthor("");
      setReviewTitle("");
      setReviewBody("");
      setReviewRating(5);
      notify("Merci ! Votre avis a été publié.", "success");
    } catch (err: unknown) {
      console.error("[Review submit]", err);
      notify("Erreur réseau lors de l'envoi de l'avis.", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#565959]">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-[#007185]">
              {dict.nav.home}
            </Link>
          </li>
          <li>/</li>
          <li>
            <Link
              href={`/category/${product.category.slug}`}
              className="hover:text-[#007185]"
            >
              {categoryName}
            </Link>
          </li>
          <li>/</li>
          <li className="line-clamp-1 font-medium text-[#0F1111]">{title}</li>
        </ol>
      </nav>

      {/* Main 3-column Amazon-style layout */}
      <div className="grid grid-cols-1 gap-6 rounded-md border border-[#D5D9D9] bg-white p-4 sm:p-6 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-5">
          <div className="relative aspect-square w-full overflow-hidden rounded-md border border-[#EAEDED] bg-[#F7F8F8]">
            <Image
              src={activeImage.url}
              alt={activeImage.alt || title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 42vw"
              onClick={() => setZoomed((z) => !z)}
              className={`cursor-zoom-in object-contain p-4 transition-transform duration-300 ${
                zoomed ? "scale-150 cursor-zoom-out" : "scale-100"
              }`}
            />
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              aria-label="Zoom"
              className="absolute bottom-3 end-3 flex h-8 w-8 items-center justify-center rounded-full border border-[#D5D9D9] bg-white/95 text-[#0F1111] shadow-xs"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            {discountPct !== null && (
              <span className="absolute start-3 top-3 rounded-sm bg-[#CC0C39] px-2 py-0.5 text-xs font-bold text-white">
                -{discountPct}%
              </span>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => {
                    setSelectedImageIdx(idx);
                    setZoomed(false);
                  }}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded border bg-[#F7F8F8] ${
                    idx === selectedImageIdx
                      ? "border-[#007185] ring-2 ring-[#007185]/30"
                      : "border-[#D5D9D9]"
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={img.alt}
                    fill
                    sizes="64px"
                    className="object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Variants */}
        <div className="space-y-4 lg:col-span-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#007185]">
              {product.brand}
            </p>
            <h1 className="mt-1 text-xl font-bold leading-snug text-[#0F1111] sm:text-2xl">
              {title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <RatingStars rating={ratingAvg} count={reviewCount} size="md" />
              <span className="text-xs text-[#565959]">
                {dict.product.sku}:{" "}
                <span className="font-mono font-medium text-[#0F1111]">
                  {activeVariant?.sku ?? product.sku}
                </span>
              </span>
            </div>
          </div>

          <div className="border-y border-[#EAEDED] py-3">
            {activeVariant && (
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-extrabold text-[#0F1111]">
                  {formatMad(activeVariant.priceCentimes, locale)}
                </span>
                {activeVariant.compareAtPriceCentimes &&
                  activeVariant.compareAtPriceCentimes > activeVariant.priceCentimes && (
                    <span className="text-sm text-[#565959] line-through">
                      {formatMad(activeVariant.compareAtPriceCentimes, locale)}
                    </span>
                  )}
              </div>
            )}
            <p className="mt-1 text-xs text-[#565959]">
              {dict.product.codAvailable} · {dict.nav.freeShippingBanner}
            </p>
          </div>

          {/* Variant Selector */}
          {product.variants.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[#0F1111]">
                {dict.product.selectVariant}:{" "}
                <span className="font-normal text-[#565959]">
                  {activeVariant?.label}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const isSelected = variant.id === activeVariant?.id;
                  const disabled = variant.stockQty <= 0;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(variant.id);
                        setQuantity(1);
                      }}
                      className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                        isSelected
                          ? "border-[#007185] bg-[#F0F8FA] text-[#0F1111] ring-1 ring-[#007185]"
                          : "border-[#D5D9D9] bg-white text-[#0F1111] hover:border-[#0F1111]"
                      } ${disabled ? "opacity-60" : ""}`}
                    >
                      <span>{variant.label}</span>
                      {disabled && (
                        <span className="ms-1.5 text-[10px] font-bold text-[#B12704]">
                          ({dict.common.outOfStock})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <h2 className="text-sm font-bold text-[#0F1111]">
              {dict.product.description}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#565959]">
              {description}
            </p>
          </div>
        </div>

        {/* Buy Box (Amazon-style right panel) */}
        <div className="lg:col-span-3">
          <div className="sticky top-28 space-y-3 rounded-md border border-[#D5D9D9] bg-[#F7F8F8] p-4">
            {activeVariant && (
              <>
                <p className="text-2xl font-extrabold text-[#0F1111]">
                  {formatMad(activeVariant.priceCentimes, locale)}
                </p>
                <StockBadge
                  stockQty={activeVariant.stockQty}
                  lowStockThreshold={activeVariant.lowStockThreshold}
                  dict={dict}
                  showExact
                />
              </>
            )}

            <div className="flex items-start gap-2 text-xs text-[#565959]">
              <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#007185]" />
              <span>{dict.product.deliveryEstimate}</span>
            </div>

            <div className="flex items-start gap-2 text-xs text-[#565959]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#067D62]" />
              <span>{dict.product.codAvailable}</span>
            </div>

            {/* Quantity selector */}
            {!outOfStock && activeVariant && (
              <div className="flex items-center justify-between border-t border-[#D5D9D9] pt-3">
                <span className="text-xs font-semibold text-[#0F1111]">
                  {dict.product.quantity}
                </span>
                <div className="inline-flex items-center rounded border border-[#D5D9D9] bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="px-2.5 py-1.5 hover:bg-[#F7F8F8]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[32px] text-center text-sm font-bold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= activeVariant.stockQty}
                    onClick={() =>
                      setQuantity((q) =>
                        Math.min(activeVariant.stockQty, 50, q + 1),
                      )
                    }
                    aria-label="Increase quantity"
                    className="px-2.5 py-1.5 hover:bg-[#F7F8F8] disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={outOfStock || !activeVariant}
              onClick={() => {
                if (!activeVariant) return;
                addToCart(
                  {
                    variantId: activeVariant.id,
                    productId: product.id,
                    slug: product.slug,
                    sku: activeVariant.sku,
                    title,
                    variantLabel: activeVariant.label,
                    imageUrl: activeImage.url,
                    unitPriceCentimes: activeVariant.priceCentimes,
                    stockQty: activeVariant.stockQty,
                  },
                  quantity,
                );
              }}
              className="btn-primary flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold"
            >
              <ShoppingCart className="h-4 w-4" />
              {outOfStock ? dict.common.outOfStock : dict.common.addToCart}
            </button>

            {whatsappQuickBuyUrl && !outOfStock && (
              <a
                href={whatsappQuickBuyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold"
              >
                <MessageCircle className="h-4 w-4" />
                {dict.common.orderViaWhatsApp}
              </a>
            )}

            <button
              type="button"
              onClick={() => void toggleWishlist(product.id)}
              className="btn-secondary flex w-full items-center justify-center gap-2 rounded-full py-2 text-xs"
            >
              <Heart
                className={`h-4 w-4 ${saved ? "fill-[#CC0C39] text-[#CC0C39]" : ""}`}
              />
              {saved ? dict.product.addedToWishlist : dict.common.wishlist}
            </button>
          </div>
        </div>
      </div>

      {/* Specs & Reviews */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Structured Specs */}
        <section className="rounded-md border border-[#D5D9D9] bg-white p-5 lg:col-span-5">
          <h2 className="border-b border-[#EAEDED] pb-2 text-base font-bold text-[#0F1111]">
            {dict.product.specifications}
          </h2>
          <table className="mt-3 w-full text-sm">
            <tbody className="divide-y divide-[#EAEDED]">
              <tr className="bg-[#F7F8F8]/60">
                <th className="w-2/5 px-3 py-2 text-start font-semibold text-[#565959]">
                  {dict.product.brand}
                </th>
                <td className="px-3 py-2 text-[#0F1111]">{product.brand}</td>
              </tr>
              <tr>
                <th className="px-3 py-2 text-start font-semibold text-[#565959]">
                  {dict.product.sku}
                </th>
                <td className="px-3 py-2 font-mono text-xs text-[#0F1111]">
                  {activeVariant?.sku ?? product.sku}
                </td>
              </tr>
              {product.specs.map((spec, idx) => (
                <tr
                  key={`${spec.label}-${idx}`}
                  className={idx % 2 === 0 ? "bg-[#F7F8F8]/60" : ""}
                >
                  <th className="px-3 py-2 text-start font-semibold text-[#565959]">
                    {spec.label}
                  </th>
                  <td className="px-3 py-2 text-[#0F1111]">{spec.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Reviews */}
        <section className="rounded-md border border-[#D5D9D9] bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEDED] pb-3">
            <h2 className="text-base font-bold text-[#0F1111]">
              {dict.product.reviews} ({reviewCount})
            </h2>
            <RatingStars rating={ratingAvg} size="md" />
          </div>

          <div className="mt-4 space-y-4">
            {reviews.length === 0 ? (
              <p className="text-sm text-[#565959]">{dict.product.noReviews}</p>
            ) : (
              reviews.map((review) => (
                <article
                  key={review.id}
                  className="border-b border-[#EAEDED] pb-4 last:border-b-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <RatingStars rating={review.rating} />
                    <span className="text-sm font-bold text-[#0F1111]">
                      {review.title}
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-[#565959]">
                    <span className="font-medium text-[#0F1111]">
                      {review.authorName}
                    </span>
                    {review.isVerified && (
                      <span className="inline-flex items-center gap-0.5 text-[#067D62]">
                        <CheckCircle2 className="h-3 w-3" />
                        Achat vérifié
                      </span>
                    )}
                    <span>·</span>
                    <span>
                      {new Date(review.createdAt).toLocaleDateString(
                        locale === "ar" ? "ar-MA" : locale === "en" ? "en-US" : "fr-MA",
                      )}
                    </span>
                  </p>
                  <p className="mt-2 text-sm text-[#0F1111]">{review.body}</p>
                </article>
              ))
            )}
          </div>

          {/* Add Review Form */}
          <form
            onSubmit={handleReviewSubmit}
            className="mt-6 space-y-3 rounded-md border border-[#EAEDED] bg-[#F7F8F8] p-4"
          >
            <h3 className="text-sm font-bold text-[#0F1111]">
              {dict.product.writeReview}
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                minLength={2}
                value={reviewAuthor}
                onChange={(e) => setReviewAuthor(e.target.value)}
                placeholder="Votre nom"
                className="rounded border border-[#D5D9D9] bg-white px-3 py-2 text-sm"
              />
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number.parseInt(e.target.value, 10))}
                className="rounded border border-[#D5D9D9] bg-white px-3 py-2 text-sm"
              >
                <option value={5}>5 ★ — Excellent</option>
                <option value={4}>4 ★ — Très bien</option>
                <option value={3}>3 ★ — Correct</option>
                <option value={2}>2 ★ — Moyen</option>
                <option value={1}>1 ★ — Décevant</option>
              </select>
            </div>
            <input
              type="text"
              required
              minLength={2}
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Titre de votre avis"
              className="w-full rounded border border-[#D5D9D9] bg-white px-3 py-2 text-sm"
            />
            <textarea
              required
              minLength={5}
              rows={3}
              value={reviewBody}
              onChange={(e) => setReviewBody(e.target.value)}
              placeholder="Partagez votre expérience avec ce produit..."
              className="w-full rounded border border-[#D5D9D9] bg-white px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="btn-secondary rounded-md px-4 py-2 text-xs font-bold"
            >
              {submittingReview ? dict.common.loading : dict.common.save}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
