"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";
import { formatMad } from "@/lib/money";
import { interpolate } from "@/lib/i18n/client";
import { MOROCCAN_CITIES } from "@/lib/morocco";
import { useStore } from "@/components/StoreProvider";

interface CouponPreviewState {
  code: string;
  discountCentimes: number;
  shippingCentimes: number;
  totalCentimes: number;
}

export function CartDrawer() {
  const {
    hydrated,
    dict,
    locale,
    cart,
    cartSubtotalCentimes,
    isCartOpen,
    closeCart,
    updateCartQty,
    removeFromCart,
    preferredCity,
    setPreferredCity,
    freeShippingThresholdCentimes,
    couponCode,
    setCouponCode,
  } = useStore();

  const [shippingCentimes, setShippingCentimes] = useState(2500);
  const [zoneLabel, setZoneLabel] = useState("ZONE_1");
  const [promoInput, setPromoInput] = useState("");
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoPreview, setPromoPreview] = useState<CouponPreviewState | null>(null);
  const [applyingPromo, setApplyingPromo] = useState(false);

  useEffect(() => {
    setPromoInput(couponCode);
  }, [couponCode]);

  useEffect(() => {
    if (!isCartOpen || !hydrated) return;
    const controller = new AbortController();
    const loadQuote = async () => {
      try {
        const params = new URLSearchParams({
          city: preferredCity,
          subtotalCentimes: String(cartSubtotalCentimes),
        });
        const res = await fetch(`/api/shipping/quote?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          zoneCode: string;
          shippingCentimes: number;
        };
        setShippingCentimes(data.shippingCentimes);
        setZoneLabel(data.zoneCode);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("[CartDrawer shipping quote]", err);
      }
    };
    void loadQuote();
    return () => controller.abort();
  }, [isCartOpen, hydrated, preferredCity, cartSubtotalCentimes]);

  useEffect(() => {
    if (cart.length === 0) {
      setPromoPreview(null);
      setPromoError(null);
    }
  }, [cart.length]);

  if (!isCartOpen) return null;

  const remainingForFree = Math.max(
    0,
    freeShippingThresholdCentimes - cartSubtotalCentimes,
  );
  const progressPct =
    freeShippingThresholdCentimes > 0
      ? Math.min(
          100,
          Math.round((cartSubtotalCentimes * 100) / freeShippingThresholdCentimes),
        )
      : 100;

  const handleApplyPromo = async (event: React.FormEvent) => {
    event.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setCouponCode("");
      setPromoPreview(null);
      setPromoError(null);
      return;
    }

    setApplyingPromo(true);
    setPromoError(null);
    try {
      const res = await fetch("/api/coupons/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          city: preferredCity,
          items: cart.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });
      const payload = (await res.json()) as
        | CouponPreviewState
        | { error?: { message?: string } };

      if (!res.ok) {
        setPromoPreview(null);
        setPromoError(
          "error" in payload && payload.error?.message
            ? payload.error.message
            : "Code promo invalide.",
        );
        return;
      }

      const valid = payload as CouponPreviewState;
      setPromoPreview(valid);
      setCouponCode(valid.code);
      setShippingCentimes(valid.shippingCentimes);
    } catch (err: unknown) {
      console.error("[CartDrawer promo]", err);
      setPromoError("Erreur lors de la vérification du code promo.");
    } finally {
      setApplyingPromo(false);
    }
  };

  const discountCentimes =
    promoPreview && promoPreview.code === couponCode
      ? promoPreview.discountCentimes
      : 0;
  const estimatedTotal = Math.max(
    0,
    cartSubtotalCentimes - discountCentimes + shippingCentimes,
  );

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label={dict.common.close}
        onClick={closeCart}
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={dict.cart.title}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-s border-[#D5D9D9] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#EAEDED] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#0F1111]" />
            <h2 className="text-base font-bold text-[#0F1111]">
              {dict.cart.title} ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label={dict.common.close}
            className="rounded-md p-1.5 text-[#565959] hover:bg-[#F7F8F8] hover:text-[#0F1111]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        {cart.length > 0 && (
          <div className="border-b border-[#EAEDED] bg-[#F7F8F8] px-4 py-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-medium text-[#0F1111]">
              <Truck className="h-3.5 w-3.5 text-[#067D62]" />
              {remainingForFree === 0 ? (
                <span className="text-[#067D62]">
                  {dict.cart.freeShippingUnlocked}
                </span>
              ) : (
                <span>
                  {interpolate(dict.cart.freeShippingRemaining, {
                    amount: formatMad(remainingForFree, locale),
                  })}
                </span>
              )}
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#D5D9D9]">
              <div
                className="h-full bg-[#067D62] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart items list */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F7F8F8] text-[#565959]">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-[#0F1111]">
                {dict.cart.emptyTitle}
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#565959]">
                {dict.cart.emptyDesc}
              </p>
              <Link
                href="/products"
                onClick={closeCart}
                className="btn-primary mt-5 rounded-md px-4 py-2 text-xs"
              >
                {dict.nav.catalog}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#EAEDED]">
              {cart.map((item) => (
                <li key={item.variantId} className="flex gap-3 py-3">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded border border-[#EAEDED] bg-[#F7F8F8]"
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      sizes="80px"
                      className="object-contain p-1"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={closeCart}
                      className="line-clamp-2 text-xs font-semibold text-[#0F1111] hover:text-[#007185]"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-[#565959]">
                      {item.variantLabel}
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#0F1111]">
                      {formatMad(item.unitPriceCentimes * item.quantity, locale)}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded border border-[#D5D9D9] bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateCartQty(item.variantId, item.quantity - 1)
                          }
                          aria-label="Decrease"
                          className="px-2 py-1 text-[#0F1111] hover:bg-[#F7F8F8]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[26px] text-center text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.stockQty}
                          onClick={() =>
                            updateCartQty(item.variantId, item.quantity + 1)
                          }
                          aria-label="Increase"
                          className="px-2 py-1 text-[#0F1111] hover:bg-[#F7F8F8] disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.variantId)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#565959] hover:text-[#B12704]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {dict.cart.remove}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Summary footer */}
        {cart.length > 0 && (
          <div className="space-y-3 border-t border-[#D5D9D9] bg-[#F7F8F8] p-4">
            {/* City shipping selector */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <label
                htmlFor="cart-city-select"
                className="font-medium text-[#565959]"
              >
                {dict.cart.cityEstimate}
              </label>
              <select
                id="cart-city-select"
                value={preferredCity}
                onChange={(e) => setPreferredCity(e.target.value)}
                className="rounded border border-[#D5D9D9] bg-white px-2 py-1 text-xs font-medium text-[#0F1111]"
              >
                {MOROCCAN_CITIES.map((city) => (
                  <option key={city.name} value={city.name}>
                    {locale === "ar" ? city.nameAr : city.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Promo code preview */}
            <form onSubmit={handleApplyPromo} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute start-2.5 top-2.5 h-3.5 w-3.5 text-[#565959]" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder={dict.cart.promoPlaceholder}
                  className="w-full rounded border border-[#D5D9D9] bg-white py-1.5 pe-2.5 ps-8 text-xs uppercase text-[#0F1111] placeholder:normal-case placeholder:text-[#565959]"
                />
              </div>
              <button
                type="submit"
                disabled={applyingPromo}
                className="btn-secondary rounded px-3 py-1.5 text-xs"
              >
                {applyingPromo ? "..." : dict.cart.applyPromo}
              </button>
            </form>
            {promoError && (
              <p className="text-[11px] font-medium text-[#B12704]">
                {promoError}
              </p>
            )}

            <div className="space-y-1.5 border-t border-[#EAEDED] pt-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#565959]">{dict.cart.subtotal}</span>
                <span className="font-semibold text-[#0F1111]">
                  {formatMad(cartSubtotalCentimes, locale)}
                </span>
              </div>
              {discountCentimes > 0 && (
                <div className="flex justify-between text-[#067D62]">
                  <span>
                    {dict.cart.discount} ({couponCode})
                  </span>
                  <span className="font-semibold">
                    -{formatMad(discountCentimes, locale)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#565959]">
                  {dict.cart.estimatedShipping} ({zoneLabel})
                </span>
                <span className="font-semibold text-[#0F1111]">
                  {shippingCentimes === 0
                    ? dict.common.free
                    : formatMad(shippingCentimes, locale)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#D5D9D9] pt-2 text-sm font-bold text-[#0F1111]">
                <span>{dict.cart.total}</span>
                <span>{formatMad(estimatedTotal, locale)}</span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={closeCart}
              className="btn-primary block w-full rounded-full py-2.5 text-center text-sm font-bold"
            >
              {dict.cart.proceedToCheckout}
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
