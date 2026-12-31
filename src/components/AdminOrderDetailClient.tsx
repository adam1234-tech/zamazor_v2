"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CodCollectionStatus, OrderStatus } from "@prisma/client";
import { ArrowLeft, MessageCircle, Printer, Save } from "lucide-react";
import { getCsrfHeader } from "@/lib/client-cookies";
import { formatMad } from "@/lib/money";
import {
  getCodStatusBadgeClass,
  getCodStatusLabel,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from "@/lib/order-labels";
import { buildAdminOrderUpdateWhatsAppUrl } from "@/lib/whatsapp";
import { useStore } from "@/components/StoreProvider";

export interface AdminOrderDetailDTO {
  id: string;
  code: string;
  status: OrderStatus;
  codStatus: CodCollectionStatus;
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  city: string;
  neighborhood: string;
  streetAddress: string;
  deliveryNote: string | null;
  shippingZoneCode: string;
  subtotalCentimes: number;
  discountCentimes: number;
  couponCodeSnapshot: string | null;
  shippingCentimes: number;
  totalCentimes: number;
  createdAt: string;
  items: Array<{
    id: string;
    titleSnapshot: string;
    variantLabelSnapshot: string;
    skuSnapshot: string;
    quantity: number;
    unitPriceCentimes: number;
    lineTotalCentimes: number;
  }>;
  auditLogs: Array<{
    id: string;
    actorRole: string;
    actorName: string | null;
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus | null;
    fromCodStatus: CodCollectionStatus | null;
    toCodStatus: CodCollectionStatus | null;
    note: string;
    createdAt: string;
  }>;
}

export function AdminOrderDetailClient({
  order,
}: {
  order: AdminOrderDetailDTO;
}) {
  const router = useRouter();
  const { dict, notify } = useStore();
  const [nextStatus, setNextStatus] = useState<OrderStatus>(order.status);
  const [nextCodStatus, setNextCodStatus] = useState<CodCollectionStatus>(
    order.codStatus,
  );
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const waUrl = buildAdminOrderUpdateWhatsAppUrl({
    customerPhone: order.customerPhone,
    customerName: order.customerName,
    orderCode: order.code,
    status: order.status,
    totalCentimes: order.totalCentimes,
    city: order.city,
  });

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getCsrfHeader() },
        body: JSON.stringify({
          status: nextStatus,
          codStatus: nextCodStatus,
          note: note.trim(),
        }),
      });
      const payload = (await res.json()) as {
        error?: { message?: string };
      };
      if (!res.ok) {
        setError(payload.error?.message ?? "Mise à jour impossible.");
        return;
      }
      setNote("");
      notify("Commande mise à jour.", "success");
      router.refresh();
    } catch (err: unknown) {
      console.error("[AdminOrderDetail update]", err);
      setError("Erreur réseau.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5D9D9] pb-3">
        <div>
          <Link
            href="/admin/orders"
            className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-[#007185] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour aux commandes
          </Link>
          <h1 className="font-mono text-2xl font-extrabold text-[#0F1111]">
            {order.code}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-whatsapp inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp Client
          </a>
          <Link
            href={`/admin/orders/${order.id}/slip`}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold"
          >
            <Printer className="h-4 w-4" />
            Bon de préparation
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Items & Customer */}
        <div className="space-y-5 lg:col-span-7">
          <section className="rounded-md border border-[#D5D9D9] bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F1111]">
                Informations client & livraison
              </h2>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getOrderStatusBadgeClass(order.status)}`}
                >
                  {getOrderStatusLabel(order.status, dict)}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getCodStatusBadgeClass(order.codStatus)}`}
                >
                  {getCodStatusLabel(order.codStatus, dict)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <p>
                <span className="text-[#565959]">Nom :</span>{" "}
                <strong>{order.customerName}</strong>
              </p>
              <p dir="ltr">
                <span className="text-[#565959]">Téléphone :</span>{" "}
                <strong>{order.customerPhone}</strong>
              </p>
              <p>
                <span className="text-[#565959]">Ville :</span>{" "}
                <strong>
                  {order.city} ({order.shippingZoneCode})
                </strong>
              </p>
              <p>
                <span className="text-[#565959]">Quartier :</span>{" "}
                <strong>{order.neighborhood}</strong>
              </p>
              <p className="sm:col-span-2">
                <span className="text-[#565959]">Adresse :</span>{" "}
                <strong>{order.streetAddress}</strong>
              </p>
              {order.deliveryNote && (
                <p className="sm:col-span-2">
                  <span className="text-[#565959]">Note livreur :</span>{" "}
                  <em>{order.deliveryNote}</em>
                </p>
              )}
            </div>
          </section>

          <section className="rounded-md border border-[#D5D9D9] bg-white p-5">
            <h2 className="mb-3 text-sm font-bold text-[#0F1111]">
              Articles commandés
            </h2>
            <table className="w-full text-xs">
              <thead className="border-b border-[#EAEDED] text-[#565959]">
                <tr>
                  <th className="py-2 text-start font-semibold">Article</th>
                  <th className="py-2 text-center font-semibold">Qté</th>
                  <th className="py-2 text-end font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEDED]">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5">
                      <p className="font-semibold text-[#0F1111]">
                        {item.titleSnapshot}
                      </p>
                      <p className="text-[11px] text-[#565959]">
                        {item.variantLabelSnapshot} · {item.skuSnapshot} (
                        {formatMad(item.unitPriceCentimes, "fr")}/u)
                      </p>
                    </td>
                    <td className="py-2.5 text-center font-bold">
                      {item.quantity}
                    </td>
                    <td className="py-2.5 text-end font-bold text-[#0F1111]">
                      {formatMad(item.lineTotalCentimes, "fr")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 space-y-1 border-t border-[#EAEDED] pt-3 text-xs">
              <div className="flex justify-between">
                <span className="text-[#565959]">Sous-total</span>
                <span className="font-semibold">
                  {formatMad(order.subtotalCentimes, "fr")}
                </span>
              </div>
              {order.discountCentimes > 0 && (
                <div className="flex justify-between text-[#067D62]">
                  <span>
                    Remise{" "}
                    {order.couponCodeSnapshot
                      ? `(${order.couponCodeSnapshot})`
                      : ""}
                  </span>
                  <span className="font-semibold">
                    -{formatMad(order.discountCentimes, "fr")}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#565959]">Livraison</span>
                <span className="font-semibold">
                  {order.shippingCentimes === 0
                    ? "Gratuite"
                    : formatMad(order.shippingCentimes, "fr")}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#D5D9D9] pt-2 text-base font-extrabold">
                <span>Total COD</span>
                <span>{formatMad(order.totalCentimes, "fr")}</span>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Transitions & Audit Log */}
        <div className="space-y-5 lg:col-span-5">
          <section className="rounded-md border border-[#D5D9D9] bg-white p-5">
            <h2 className="mb-3 text-sm font-bold text-[#0F1111]">
              Mettre à jour le statut & COD
            </h2>

            {error && (
              <p className="mb-3 rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B12704]">
                {error}
              </p>
            )}

            <form onSubmit={handleUpdate} className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold">
                  Statut commande
                </label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                  className="w-full rounded border border-[#D5D9D9] bg-white px-2.5 py-2"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="CONFIRMED">CONFIRMED</option>
                  <option value="PACKED">PACKED</option>
                  <option value="SHIPPED">SHIPPED</option>
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="CANCELLED">CANCELLED (restitue le stock)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">
                  Encaissement COD
                </label>
                <select
                  value={nextCodStatus}
                  onChange={(e) =>
                    setNextCodStatus(e.target.value as CodCollectionStatus)
                  }
                  className="w-full rounded border border-[#D5D9D9] bg-white px-2.5 py-2"
                >
                  <option value="UNPAID">UNPAID</option>
                  <option value="COLLECTED">COLLECTED</option>
                  <option value="RETURNED">RETURNED</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">
                  Note interne (obligatoire) *
                </label>
                <textarea
                  required
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="ex: Confirmé par téléphone/WhatsApp, remis au livreur..."
                  className="w-full rounded border border-[#D5D9D9] px-2.5 py-2"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="btn-primary flex w-full items-center justify-center gap-1.5 rounded-md py-2 font-bold"
              >
                <Save className="h-4 w-4" />
                {saving ? "Mise à jour..." : "Enregistrer la transition"}
              </button>
            </form>
          </section>

          <section className="rounded-md border border-[#D5D9D9] bg-white p-5">
            <h2 className="mb-3 text-sm font-bold text-[#0F1111]">
              Journal d&apos;audit ({order.auditLogs.length})
            </h2>
            <ol className="space-y-3 text-xs">
              {order.auditLogs.map((log) => (
                <li
                  key={log.id}
                  className="border-s-2 border-[#007185] ps-3"
                >
                  <p className="font-semibold text-[#0F1111]">{log.note}</p>
                  <p className="mt-0.5 text-[11px] text-[#565959]">
                    {log.toStatus ? `Statut: ${log.toStatus}` : ""}
                    {log.toCodStatus ? ` · COD: ${log.toCodStatus}` : ""}
                  </p>
                  <p className="text-[10px] text-[#888C8C]">
                    {log.actorName ?? log.actorRole} ·{" "}
                    {new Date(log.createdAt).toLocaleString("fr-MA")}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
