"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  Banknote,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
} from "lucide-react";
import { formatMad } from "@/lib/money";
import { MOROCCAN_CITIES, normalizeMoroccanPhone } from "@/lib/morocco";
import { useStore } from "@/components/StoreProvider";

export interface SavedAddressOption {
  id: string;
  label: string;
  fullName: string;
  phoneNormalized: string;
  city: string;
  neighborhood: string;
  street: string;
  notes: string | null;
  isDefault: boolean;
}

const checkoutFormSchema = z.object({
  customerName: z.string().trim().min(2, "Le nom complet est requis").max(120),
  customerPhone: z
    .string()
    .trim()
    .min(10, "Le numéro de téléphone est requis")
    .refine(
      (val) => Boolean(normalizeMoroccanPhone(val)),
      "Numéro marocain invalide (ex: 0612345678, 0712345678 ou +212612345678)",
    ),
  customerEmail: z
    .string()
    .trim()
    .email("Adresse email invalide")
    .optional()
    .or(z.literal("")),
  city: z.string().trim().min(2, "La ville est requise"),
  neighborhood: z.string().trim().min(2, "Le quartier est requis").max(120),
  streetAddress: z
    .string()
    .trim()
    .min(5, "L'adresse complète est requise")
    .max(250),
  deliveryNote: z.string().trim().max(400).optional().or(z.literal("")),
  paymentMethod: z.enum(["COD", "CMI"]),
});

type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

interface ShippingState {
  zoneCode: string;
  etaDays: string;
  shippingCentimes: number;
  freeShippingApplied: boolean;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `zmz-${crypto.randomUUID()}`;
  }
  return `zmz-${Date.now()}-${Math.random().toString(36).slice(2, 14)}`;
}

export function CheckoutClient({
  initialUser,
  savedAddresses,
}: {
  initialUser: { fullName: string; email: string; phone: string | null } | null;
  savedAddresses: SavedAddressOption[];
}) {
  const router = useRouter();
  const {
    hydrated,
    locale,
    dict,
    cart,
    cartSubtotalCentimes,
    preferredCity,
    setPreferredCity,
    couponCode,
    setCouponCode,
    clearCart,
    notify,
  } = useStore();

  const defaultAddr =
    savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      customerName: defaultAddr?.fullName ?? initialUser?.fullName ?? "",
      customerPhone: defaultAddr?.phoneNormalized ?? initialUser?.phone ?? "",
      customerEmail: initialUser?.email ?? "",
      city: defaultAddr?.city ?? preferredCity ?? "Casablanca",
      neighborhood: defaultAddr?.neighborhood ?? "",
      streetAddress: defaultAddr?.street ?? "",
      deliveryNote: defaultAddr?.notes ?? "",
      paymentMethod: "COD",
    },
  });

  const watchedCity = watch("city");
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());
  const cartSignature = useMemo(
    () => cart.map((i) => `${i.variantId}:${i.quantity}`).join("|"),
    [cart],
  );

  // Regenerate idempotency key only when the cart contents actually change
  const prevSigRef = useRef<string>("");
  useEffect(() => {
    if (prevSigRef.current && prevSigRef.current !== cartSignature) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }
    prevSigRef.current = cartSignature;
  }, [cartSignature]);

  const [shipping, setShipping] = useState<ShippingState>({
    zoneCode: "ZONE_1",
    etaDays: "24h - 48h",
    shippingCentimes: 2500,
    freeShippingApplied: false,
  });
  const [promoInput, setPromoInput] = useState(couponCode);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountCentimes: number;
  } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    setPromoInput(couponCode);
  }, [couponCode]);

  useEffect(() => {
    if (!hydrated || cart.length === 0 || !watchedCity) return;
    setPreferredCity(watchedCity);
    const controller = new AbortController();
    const fetchQuote = async () => {
      try {
        const params = new URLSearchParams({
          city: watchedCity,
          subtotalCentimes: String(cartSubtotalCentimes),
        });
        const res = await fetch(`/api/shipping/quote?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as ShippingState;
        setShipping(data);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("[Checkout shipping quote]", err);
      }
    };
    void fetchQuote();
    return () => controller.abort();
  }, [hydrated, cart.length, watchedCity, cartSubtotalCentimes, setPreferredCity]);

  // Re-verify existing coupon automatically when cart or city changes
  useEffect(() => {
    if (!hydrated || !couponCode || cart.length === 0) {
      setAppliedCoupon(null);
      return;
    }
    const controller = new AbortController();
    const verify = async () => {
      try {
        const res = await fetch("/api/coupons/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            code: couponCode,
            city: watchedCity,
            items: cart.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
            })),
          }),
        });
        if (!res.ok) {
          setAppliedCoupon(null);
          return;
        }
        const data = (await res.json()) as {
          code: string;
          discountCentimes: number;
          shippingCentimes: number;
        };
        setAppliedCoupon({
          code: data.code,
          discountCentimes: data.discountCentimes,
        });
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("[Checkout auto coupon verify]", err);
      }
    };
    void verify();
    return () => controller.abort();
  }, [hydrated, couponCode, cart, watchedCity]);

  const handleApplyPromo = async () => {
    const clean = promoInput.trim().toUpperCase();
    if (!clean) {
      setCouponCode("");
      setAppliedCoupon(null);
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
          code: clean,
          city: watchedCity,
          items: cart.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const payload = (await res.json()) as {
        code?: string;
        discountCentimes?: number;
        error?: { message?: string };
      };
      if (!res.ok || !payload.code || typeof payload.discountCentimes !== "number") {
        setAppliedCoupon(null);
        setPromoError(payload.error?.message ?? "Code promo invalide.");
        return;
      }
      setCouponCode(payload.code);
      setAppliedCoupon({
        code: payload.code,
        discountCentimes: payload.discountCentimes,
      });
      notify(`Code ${payload.code} appliqué.`, "success");
    } catch (err: unknown) {
      console.error("[Checkout apply promo]", err);
      setPromoError("Erreur lors de la validation du code promo.");
    } finally {
      setApplyingPromo(false);
    }
  };

  const applySavedAddress = (addr: SavedAddressOption) => {
    setValue("customerName", addr.fullName, { shouldValidate: true });
    setValue("customerPhone", addr.phoneNormalized, { shouldValidate: true });
    setValue("city", addr.city, { shouldValidate: true });
    setValue("neighborhood", addr.neighborhood, { shouldValidate: true });
    setValue("streetAddress", addr.street, { shouldValidate: true });
    setValue("deliveryNote", addr.notes ?? "");
  };

  const onSubmit = async (values: CheckoutFormValues) => {
    setSubmitError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idempotencyKeyRef.current,
          customerName: values.customerName,
          customerPhone: values.customerPhone,
          customerEmail: values.customerEmail || "",
          city: values.city,
          neighborhood: values.neighborhood,
          streetAddress: values.streetAddress,
          deliveryNote: values.deliveryNote || "",
          paymentMethod: "COD",
          couponCode: appliedCoupon?.code ?? "",
          items: cart.map((item) => ({
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });

      const payload = (await res.json()) as {
        order?: { code: string };
        error?: { message?: string };
      };

      if (!res.ok || !payload.order?.code) {
        setSubmitError(
          payload.error?.message ??
            "Impossible de valider votre commande. Vérifiez les informations et le stock.",
        );
        return;
      }

      clearCart();
      router.push(`/order-confirmed/${encodeURIComponent(payload.order.code)}`);
    } catch (err: unknown) {
      console.error("[Checkout submit]", err);
      setSubmitError(
        "Erreur de connexion. Vous pouvez réessayer sans risque de double commande.",
      );
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-8">
        <div className="h-96 animate-pulse rounded-md border border-[#D5D9D9] bg-white" />
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#D5D9D9] bg-white text-[#565959]">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-[#0F1111]">
          {dict.checkout.emptyCartTitle}
        </h1>
        <p className="mt-2 text-sm text-[#565959]">
          {dict.checkout.emptyCartDesc}
        </p>
        <Link
          href="/products"
          className="btn-primary mt-6 rounded-full px-6 py-2.5 text-sm font-bold"
        >
          {dict.nav.catalog}
        </Link>
      </div>
    );
  }

  const discountCentimes = appliedCoupon?.discountCentimes ?? 0;
  const totalCentimes = Math.max(
    0,
    cartSubtotalCentimes - discountCentimes + shipping.shippingCentimes,
  );

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8">
      <div className="mb-6 border-b border-[#D5D9D9] pb-3">
        <h1 className="text-2xl font-bold text-[#0F1111]">
          {dict.checkout.title}
        </h1>
        <p className="mt-1 text-sm text-[#565959]">{dict.checkout.subtitle}</p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B12704]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        {/* Left: Form sections */}
        <div className="space-y-5 lg:col-span-7">
          {savedAddresses.length > 0 && (
            <div className="rounded-md border border-[#D5D9D9] bg-white p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#0F1111]">
                <MapPin className="h-4 w-4 text-[#007185]" />
                <span>{dict.account.savedAddresses}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="btn-secondary rounded-md px-3 py-1.5 text-start text-xs"
                  >
                    <span className="font-bold">{addr.label}</span> — {addr.city}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 1. Contact */}
          <section className="rounded-md border border-[#D5D9D9] bg-white p-5">
            <h2 className="mb-4 text-base font-bold text-[#0F1111]">
              {dict.checkout.contactTitle}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#0F1111]">
                  {dict.checkout.fullName} *
                </label>
                <input
                  type="text"
                  {...register("customerName")}
                  placeholder="ex: Youssef El Amrani"
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs text-[#B12704]">
                    {errors.customerName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1111]">
                  {dict.checkout.phone} *
                </label>
                <input
                  type="tel"
                  {...register("customerPhone")}
                  placeholder="0612345678"
                  dir="ltr"
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
                />
                <p className="mt-1 text-[11px] text-[#565959]">
                  {dict.checkout.phoneHint}
                </p>
                {errors.customerPhone && (
                  <p className="mt-1 text-xs text-[#B12704]">
                    {errors.customerPhone.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1111]">
                  {dict.checkout.emailOptional}
                </label>
                <input
                  type="email"
                  {...register("customerEmail")}
                  placeholder="client@exemple.ma"
                  dir="ltr"
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
                />
                {errors.customerEmail && (
                  <p className="mt-1 text-xs text-[#B12704]">
                    {errors.customerEmail.message}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* 2. Address */}
          <section className="rounded-md border border-[#D5D9D9] bg-white p-5">
            <h2 className="mb-4 text-base font-bold text-[#0F1111]">
              {dict.checkout.addressTitle}
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1111]">
                  {dict.checkout.city} *
                </label>
                <select
                  {...register("city")}
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
                >
                  {MOROCCAN_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {locale === "ar" ? c.nameAr : c.name}
                    </option>
                  ))}
                </select>
                {errors.city && (
                  <p className="mt-1 text-xs text-[#B12704]">
                    {errors.city.message}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1111]">
                  {dict.checkout.neighborhood} *
                </label>
                <input
                  type="text"
                  {...register("neighborhood")}
                  placeholder="ex: Maarif, Agdal, Hamria..."
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
                />
                {errors.neighborhood && (
                  <p className="mt-1 text-xs text-[#B12704]">
                    {errors.neighborhood.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#0F1111]">
                  {dict.checkout.streetAddress} *
                </label>
                <input
                  type="text"
                  {...register("streetAddress")}
                  placeholder="Rue, numéro d'immeuble, étage, appartement"
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
                />
                {errors.streetAddress && (
                  <p className="mt-1 text-xs text-[#B12704]">
                    {errors.streetAddress.message}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-[#0F1111]">
                  {dict.checkout.deliveryNote}
                </label>
                <textarea
                  rows={2}
                  {...register("deliveryNote")}
                  placeholder="Créneau préféré, point de repère..."
                  className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
                />
              </div>
            </div>
          </section>

          {/* 3. Payment */}
          <section className="rounded-md border border-[#D5D9D9] bg-white p-5">
            <h2 className="mb-4 text-base font-bold text-[#0F1111]">
              {dict.checkout.paymentTitle}
            </h2>
            <div className="space-y-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-md border-2 border-[#007185] bg-[#F0F8FA] p-4">
                <input
                  type="radio"
                  value="COD"
                  {...register("paymentMethod")}
                  className="mt-1 h-4 w-4 accent-[#007185]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#0F1111]">
                    <Banknote className="h-4 w-4 text-[#067D62]" />
                    <span>{dict.checkout.codTitle}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#565959]">
                    {dict.checkout.codDesc}
                  </p>
                </div>
              </label>

              <div className="flex items-start gap-3 rounded-md border border-[#EAEDED] bg-[#F7F8F8] p-4 opacity-70">
                <input
                  type="radio"
                  disabled
                  className="mt-1 h-4 w-4"
                />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#565959]">
                    <CreditCard className="h-4 w-4" />
                    <span>{dict.checkout.cmiTitle}</span>
                    <span className="rounded bg-[#EAEDED] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#565959]">
                      {dict.checkout.cmiSoon}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 space-y-4 rounded-md border border-[#D5D9D9] bg-white p-5">
            <h2 className="border-b border-[#EAEDED] pb-3 text-base font-bold text-[#0F1111]">
              {dict.checkout.summaryTitle} ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>

            <ul className="max-h-72 divide-y divide-[#EAEDED] overflow-y-auto pe-1">
              {cart.map((item) => (
                <li key={item.variantId} className="flex gap-3 py-2.5">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded border border-[#EAEDED] bg-[#F7F8F8]">
                    <Image
                      src={item.imageUrl}
                      alt={item.title}
                      fill
                      sizes="56px"
                      className="object-contain p-0.5"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-xs font-semibold text-[#0F1111]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[#565959]">
                      {item.variantLabel} × {item.quantity}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-[#0F1111]">
                    {formatMad(item.unitPriceCentimes * item.quantity, locale)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Coupon */}
            <div className="border-t border-[#EAEDED] pt-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute start-2.5 top-2.5 h-3.5 w-3.5 text-[#565959]" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder={dict.cart.promoPlaceholder}
                    className="w-full rounded border border-[#D5D9D9] bg-white py-2 pe-2.5 ps-8 text-xs uppercase text-[#0F1111]"
                  />
                </div>
                <button
                  type="button"
                  disabled={applyingPromo}
                  onClick={() => void handleApplyPromo()}
                  className="btn-secondary rounded px-3 py-2 text-xs font-semibold"
                >
                  {applyingPromo ? "..." : dict.cart.applyPromo}
                </button>
              </div>
              {promoError && (
                <p className="mt-1 text-[11px] text-[#B12704]">{promoError}</p>
              )}
            </div>

            {/* Totals */}
            <div className="space-y-2 border-t border-[#EAEDED] pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#565959]">{dict.cart.subtotal}</span>
                <span className="font-semibold text-[#0F1111]">
                  {formatMad(cartSubtotalCentimes, locale)}
                </span>
              </div>

              {discountCentimes > 0 && (
                <div className="flex justify-between text-[#067D62]">
                  <span>
                    {dict.cart.discount} ({appliedCoupon?.code})
                  </span>
                  <span className="font-semibold">
                    -{formatMad(discountCentimes, locale)}
                  </span>
                </div>
              )}

              <div className="flex justify-between">
                <span className="inline-flex items-center gap-1.5 text-[#565959]">
                  <Truck className="h-3.5 w-3.5 text-[#007185]" />
                  {dict.cart.estimatedShipping} ({shipping.zoneCode})
                </span>
                <span className="font-semibold text-[#0F1111]">
                  {shipping.shippingCentimes === 0
                    ? dict.common.free
                    : formatMad(shipping.shippingCentimes, locale)}
                </span>
              </div>

              <div className="flex justify-between border-t border-[#D5D9D9] pt-3 text-lg font-extrabold text-[#0F1111]">
                <span>{dict.cart.total}</span>
                <span>{formatMad(totalCentimes, locale)}</span>
              </div>
              <p className="text-[11px] text-[#565959]">
                Délai estimé ({watchedCity}) : {shipping.etaDays}
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold"
            >
              <Lock className="h-4 w-4" />
              {isSubmitting
                ? dict.checkout.placingOrder
                : dict.checkout.placeOrder}
            </button>

            <p className="flex items-start gap-1.5 text-[11px] leading-snug text-[#565959]">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#067D62]" />
              <span>{dict.checkout.secureNotice}</span>
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
