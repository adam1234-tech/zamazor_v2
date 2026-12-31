import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Lock, MessageCircle, PackageSearch } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { getDictionary, getRequestLocale } from "@/lib/i18n";
import { formatMad } from "@/lib/money";
import { formatMoroccanPhoneDisplay } from "@/lib/morocco";
import {
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
  LAST_ORDER_COOKIE_NAME,
} from "@/lib/order-labels";
import { buildOrderConfirmationWhatsAppUrl } from "@/lib/whatsapp";
import { CopyOrderCodeButton } from "@/components/CopyOrderCodeButton";

export const metadata: Metadata = {
  title: "Commande confirmée",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OrderConfirmedPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const [{ code }, locale, session, cookieStore] = await Promise.all([
    params,
    getRequestLocale(),
    getSession(),
    cookies(),
  ]);
  const dict = getDictionary(locale);

  const normalizedCode = decodeURIComponent(code).trim().toUpperCase();
  const order = await prisma.order.findUnique({
    where: { code: normalizedCode },
    include: { items: true },
  });

  if (!order) {
    notFound();
  }

  const lastOrderCookie = cookieStore.get(LAST_ORDER_COOKIE_NAME)?.value;
  const canViewFullDetails =
    lastOrderCookie === order.code ||
    session?.user.role === "ADMIN" ||
    (session && order.userId === session.user.id);

  if (!canViewFullDetails) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-md border border-[#D5D9D9] bg-white p-8">
          <Lock className="mx-auto mb-3 h-10 w-10 text-[#565959]" />
          <h1 className="text-xl font-bold text-[#0F1111]">
            {dict.confirmation.orderCodeLabel} :{" "}
            <span className="font-mono">{order.code}</span>
          </h1>
          <p className="mt-2 text-sm text-[#565959]">
            Pour protéger vos coordonnées personnelles, veuillez vérifier votre
            numéro de téléphone sur la page de suivi.
          </p>
          <Link
            href={`/orders?code=${encodeURIComponent(order.code)}`}
            className="btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
          >
            <PackageSearch className="h-4 w-4" />
            {dict.confirmation.trackOrderCta}
          </Link>
        </div>
      </div>
    );
  }

  const merchantNumber = getServerEnv().WHATSAPP_MERCHANT_NUMBER;
  const whatsappUrl = buildOrderConfirmationWhatsAppUrl({
    merchantNumber,
    orderCode: order.code,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    city: order.city,
    neighborhood: order.neighborhood,
    streetAddress: order.streetAddress,
    deliveryNote: order.deliveryNote,
    items: order.items.map((item) => ({
      title: item.titleSnapshot,
      variantLabel: item.variantLabelSnapshot,
      quantity: item.quantity,
      lineTotalCentimes: item.lineTotalCentimes,
    })),
    subtotalCentimes: order.subtotalCentimes,
    discountCentimes: order.discountCentimes,
    couponCode: order.couponCodeSnapshot,
    shippingCentimes: order.shippingCentimes,
    totalCentimes: order.totalCentimes,
    locale,
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-md border border-[#D5D9D9] bg-white p-6 sm:p-8">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#067D62]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#0F1111]">
            {dict.confirmation.title}
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-[#565959]">
            {dict.confirmation.subtitle}
          </p>

          <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-3 rounded-md border border-[#D5D9D9] bg-[#F7F8F8] px-4 py-2.5">
            <span className="text-xs font-medium text-[#565959]">
              {dict.confirmation.orderCodeLabel}
            </span>
            <span className="font-mono text-lg font-extrabold text-[#0F1111]">
              {order.code}
            </span>
            <CopyOrderCodeButton code={order.code} />
          </div>

          <div className="mt-6">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp inline-flex items-center justify-center gap-2 rounded-full px-7 py-3 text-sm font-bold shadow-sm"
            >
              <MessageCircle className="h-5 w-5" />
              {dict.confirmation.whatsappCta}
            </a>
            <p className="mt-2 text-xs text-[#565959]">
              {dict.confirmation.whatsappHint}
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 border-t border-[#EAEDED] pt-6 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#565959]">
              {dict.confirmation.customerDetails}
            </h2>
            <p className="mt-2 text-sm font-bold text-[#0F1111]">
              {order.customerName}
            </p>
            <p className="text-sm text-[#565959]" dir="ltr">
              {formatMoroccanPhoneDisplay(order.customerPhone)}
            </p>
            <p className="mt-1 text-sm text-[#565959]">
              {order.streetAddress}, {order.neighborhood}
            </p>
            <p className="text-sm font-medium text-[#0F1111]">
              {order.city} ({order.shippingZoneCode})
            </p>
            {order.deliveryNote && (
              <p className="mt-1 text-xs italic text-[#565959]">
                Note : {order.deliveryNote}
              </p>
            )}
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#565959]">
              {dict.confirmation.statusTitle}
            </h2>
            <div className="mt-2">
              <span
                className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${getOrderStatusBadgeClass(order.status)}`}
              >
                {getOrderStatusLabel(order.status, dict)}
              </span>
            </div>
            <p className="mt-3 text-xs text-[#565959]">
              Méthode de paiement :{" "}
              <strong className="text-[#0F1111]">
                Cash on Delivery (COD)
              </strong>
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-[#EAEDED] pt-5">
          <h2 className="mb-3 text-sm font-bold text-[#0F1111]">
            {dict.confirmation.itemsTitle}
          </h2>
          <ul className="divide-y divide-[#EAEDED]">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded border border-[#EAEDED] bg-[#F7F8F8]">
                  <Image
                    src={item.imageSnapshot}
                    alt={item.titleSnapshot}
                    fill
                    sizes="56px"
                    className="object-contain p-0.5"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-medium text-[#0F1111]">
                    {item.titleSnapshot}
                  </p>
                  <p className="text-xs text-[#565959]">
                    {item.variantLabelSnapshot} · {item.skuSnapshot} ×{" "}
                    {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#0F1111]">
                  {formatMad(item.lineTotalCentimes, locale)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-1.5 border-t border-[#EAEDED] pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-[#565959]">{dict.cart.subtotal}</span>
              <span className="font-semibold text-[#0F1111]">
                {formatMad(order.subtotalCentimes, locale)}
              </span>
            </div>
            {order.discountCentimes > 0 && (
              <div className="flex justify-between text-[#067D62]">
                <span>
                  {dict.cart.discount}
                  {order.couponCodeSnapshot
                    ? ` (${order.couponCodeSnapshot})`
                    : ""}
                </span>
                <span className="font-semibold">
                  -{formatMad(order.discountCentimes, locale)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#565959]">
                {dict.cart.estimatedShipping}
              </span>
              <span className="font-semibold text-[#0F1111]">
                {order.shippingCentimes === 0
                  ? dict.common.free
                  : formatMad(order.shippingCentimes, locale)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#D5D9D9] pt-2 text-lg font-extrabold text-[#0F1111]">
              <span>{dict.cart.total} (COD)</span>
              <span>{formatMad(order.totalCentimes, locale)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/orders?code=${encodeURIComponent(order.code)}`}
            className="btn-secondary rounded-full px-5 py-2.5 text-xs font-bold"
          >
            {dict.confirmation.trackOrderCta}
          </Link>
          <Link
            href="/products"
            className="btn-primary rounded-full px-5 py-2.5 text-xs font-bold"
          >
            {dict.confirmation.continueShopping}
          </Link>
        </div>
      </div>
    </div>
  );
}
