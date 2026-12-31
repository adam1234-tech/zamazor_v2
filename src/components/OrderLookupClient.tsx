"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { CodCollectionStatus, OrderStatus } from "@prisma/client";
import { AlertCircle, Search } from "lucide-react";
import { formatMad } from "@/lib/money";
import {
  getCodStatusBadgeClass,
  getCodStatusLabel,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from "@/lib/order-labels";
import { useStore } from "@/components/StoreProvider";
import { OrderStatusTimeline } from "@/components/OrderStatusTimeline";

interface LookedUpOrder {
  code: string;
  status: OrderStatus;
  codStatus: CodCollectionStatus;
  customerName: string;
  city: string;
  neighborhood: string;
  shippingZoneCode: string;
  subtotalCentimes: number;
  discountCentimes: number;
  couponCodeSnapshot: string | null;
  shippingCentimes: number;
  totalCentimes: number;
  createdAt: string;
  items: Array<{
    id: string;
    productSlugSnapshot: string;
    titleSnapshot: string;
    variantLabelSnapshot: string;
    imageSnapshot: string;
    quantity: number;
    lineTotalCentimes: number;
  }>;
  timeline: Array<{
    id: string;
    toStatus: OrderStatus | null;
    createdAt: string;
  }>;
}

export function OrderLookupClient({
  initialCode = "",
}: {
  initialCode?: string;
}) {
  const { dict, locale } = useStore();
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<LookedUpOrder | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const res = await fetch("/api/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          phone: phone.trim(),
        }),
      });
      const payload = (await res.json()) as {
        order?: LookedUpOrder;
        error?: { message?: string };
      };
      if (!res.ok || !payload.order) {
        setError(payload.error?.message ?? dict.orders.notFound);
        return;
      }
      setOrder(payload.order);
    } catch (err: unknown) {
      console.error("[OrderLookup]", err);
      setError("Erreur lors de la recherche. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-[#0F1111]">
          {dict.orders.lookupTitle}
        </h1>
        <p className="mt-1 text-sm text-[#565959]">
          {dict.orders.lookupSubtitle}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-3 rounded-md border border-[#D5D9D9] bg-white p-5 sm:grid-cols-12"
      >
        <div className="sm:col-span-5">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder={dict.orders.orderCodePlaceholder}
            dir="ltr"
            className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2.5 font-mono text-sm uppercase text-[#0F1111]"
          />
        </div>
        <div className="sm:col-span-5">
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={dict.orders.phonePlaceholder}
            dir="ltr"
            className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2.5 text-sm text-[#0F1111]"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex h-full w-full items-center justify-center gap-1.5 rounded-md px-4 py-2.5 text-sm font-bold"
          >
            <Search className="h-4 w-4" />
            {loading ? "..." : dict.orders.lookupButton}
          </button>
        </div>
      </form>

      {error && (
        <div className="mt-5 flex items-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#B12704]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {order && (
        <div className="mt-6 space-y-5 rounded-md border border-[#D5D9D9] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEDED] pb-4">
            <div>
              <p className="text-xs font-medium text-[#565959]">
                {dict.confirmation.orderCodeLabel}
              </p>
              <p className="font-mono text-xl font-extrabold text-[#0F1111]">
                {order.code}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${getOrderStatusBadgeClass(order.status)}`}
              >
                {getOrderStatusLabel(order.status, dict)}
              </span>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${getCodStatusBadgeClass(order.codStatus)}`}
              >
                {getCodStatusLabel(order.codStatus, dict)}
              </span>
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-sm font-bold text-[#0F1111]">
              {dict.orders.timelineTitle}
            </h2>
            <OrderStatusTimeline status={order.status} dict={dict} />
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-[#EAEDED] pt-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase text-[#565959]">
                {dict.confirmation.customerDetails}
              </p>
              <p className="mt-1 font-semibold text-[#0F1111]">
                {order.customerName}
              </p>
              <p className="text-[#565959]">
                {order.neighborhood}, {order.city} ({order.shippingZoneCode})
              </p>
            </div>
            <div className="space-y-1 text-sm sm:text-end">
              <p className="text-[#565959]">
                {dict.cart.subtotal} :{" "}
                <strong className="text-[#0F1111]">
                  {formatMad(order.subtotalCentimes, locale)}
                </strong>
              </p>
              {order.discountCentimes > 0 && (
                <p className="text-[#067D62]">
                  {dict.cart.discount} : -
                  {formatMad(order.discountCentimes, locale)}
                </p>
              )}
              <p className="text-[#565959]">
                {dict.cart.estimatedShipping} :{" "}
                <strong className="text-[#0F1111]">
                  {order.shippingCentimes === 0
                    ? dict.common.free
                    : formatMad(order.shippingCentimes, locale)}
                </strong>
              </p>
              <p className="text-base font-extrabold text-[#0F1111]">
                {dict.cart.total} : {formatMad(order.totalCentimes, locale)}
              </p>
            </div>
          </div>

          <div className="border-t border-[#EAEDED] pt-4">
            <h3 className="mb-3 text-sm font-bold text-[#0F1111]">
              {dict.confirmation.itemsTitle}
            </h3>
            <ul className="divide-y divide-[#EAEDED]">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2.5">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded border border-[#EAEDED] bg-[#F7F8F8]">
                    <Image
                      src={item.imageSnapshot}
                      alt={item.titleSnapshot}
                      fill
                      sizes="48px"
                      className="object-contain p-0.5"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.productSlugSnapshot}`}
                      className="line-clamp-1 text-sm font-medium text-[#0F1111] hover:text-[#007185]"
                    >
                      {item.titleSnapshot}
                    </Link>
                    <p className="text-xs text-[#565959]">
                      {item.variantLabelSnapshot} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#0F1111]">
                    {formatMad(item.lineTotalCentimes, locale)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
