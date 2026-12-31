"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { CodCollectionStatus, OrderStatus } from "@prisma/client";
import { Download, MessageCircle, Printer, Search } from "lucide-react";
import { formatMad } from "@/lib/money";
import {
  getCodStatusBadgeClass,
  getCodStatusLabel,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from "@/lib/order-labels";
import { buildAdminOrderUpdateWhatsAppUrl } from "@/lib/whatsapp";
import { useStore } from "@/components/StoreProvider";

export interface AdminOrderListItem {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  city: string;
  shippingZoneCode: string;
  status: OrderStatus;
  codStatus: CodCollectionStatus;
  paymentMethod: string;
  totalCentimes: number;
  itemCount: number;
  createdAt: string;
}

export function AdminOrdersClient({
  orders,
  total,
}: {
  orders: AdminOrderListItem[];
  total: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { dict } = useStore();

  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [codStatus, setCodStatus] = useState(searchParams.get("codStatus") ?? "");

  const applyFilter = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status) params.set("status", status);
    if (codStatus) params.set("codStatus", codStatus);
    const qs = params.toString();
    router.push(qs ? `/admin/orders?${qs}` : "/admin/orders");
  };

  const exportParams = new URLSearchParams();
  if (searchParams.get("q")) exportParams.set("q", searchParams.get("q")!);
  if (searchParams.get("status"))
    exportParams.set("status", searchParams.get("status")!);
  if (searchParams.get("codStatus"))
    exportParams.set("codStatus", searchParams.get("codStatus")!);
  const exportHref = exportParams.toString()
    ? `/api/admin/orders/export?${exportParams.toString()}`
    : "/api/admin/orders/export";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5D9D9] pb-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1111]">
            Gestion des commandes
          </h1>
          <p className="text-xs text-[#565959]">{total} commande(s)</p>
        </div>
        <a
          href={exportHref}
          className="btn-secondary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-bold"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </a>
      </div>

      {/* Filters */}
      <form
        onSubmit={applyFilter}
        className="grid grid-cols-1 gap-3 rounded-md border border-[#D5D9D9] bg-white p-3 sm:grid-cols-12"
      >
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Order ID, client, téléphone ou ville..."
          className="rounded border border-[#D5D9D9] px-3 py-1.5 text-xs sm:col-span-5"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded border border-[#D5D9D9] bg-white px-2.5 py-1.5 text-xs sm:col-span-3"
        >
          <option value="">Tous statuts</option>
          <option value="PENDING">PENDING</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="PACKED">PACKED</option>
          <option value="SHIPPED">SHIPPED</option>
          <option value="DELIVERED">DELIVERED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
        <select
          value={codStatus}
          onChange={(e) => setCodStatus(e.target.value)}
          className="rounded border border-[#D5D9D9] bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
        >
          <option value="">Tous COD</option>
          <option value="UNPAID">UNPAID</option>
          <option value="COLLECTED">COLLECTED</option>
          <option value="RETURNED">RETURNED</option>
        </select>
        <button
          type="submit"
          className="btn-primary inline-flex items-center justify-center gap-1 rounded px-3 py-1.5 text-xs font-bold sm:col-span-2"
        >
          <Search className="h-3.5 w-3.5" />
          Filtrer
        </button>
      </form>

      {/* Orders Table */}
      <div className="overflow-x-auto rounded-md border border-[#D5D9D9] bg-white">
        <table className="w-full min-w-[860px] text-start text-xs">
          <thead className="border-b border-[#D5D9D9] bg-[#EAEDED] text-[#0F1111]">
            <tr>
              <th className="px-3 py-2.5 text-start font-bold">Référence</th>
              <th className="px-3 py-2.5 text-start font-bold">Client</th>
              <th className="px-3 py-2.5 text-start font-bold">Ville</th>
              <th className="px-3 py-2.5 text-start font-bold">Total (MAD)</th>
              <th className="px-3 py-2.5 text-start font-bold">Statut</th>
              <th className="px-3 py-2.5 text-start font-bold">COD</th>
              <th className="px-3 py-2.5 text-end font-bold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAEDED]">
            {orders.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-sm text-[#565959]"
                >
                  Aucune commande ne correspond à vos filtres.
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const waUrl = buildAdminOrderUpdateWhatsAppUrl({
                  customerPhone: order.customerPhone,
                  customerName: order.customerName,
                  orderCode: order.code,
                  status: order.status,
                  totalCentimes: order.totalCentimes,
                  city: order.city,
                });

                return (
                  <tr key={order.id} className="hover:bg-[#F7F8F8]">
                    <td className="px-3 py-2.5">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-mono font-bold text-[#007185] hover:underline"
                      >
                        {order.code}
                      </Link>
                      <p className="text-[11px] text-[#565959]">
                        {new Date(order.createdAt).toLocaleDateString("fr-MA")} ·{" "}
                        {order.itemCount} art.
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#0F1111]">
                        {order.customerName}
                      </p>
                      <p className="text-[11px] text-[#565959]" dir="ltr">
                        {order.customerPhone}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-[#565959]">
                      {order.city}{" "}
                      <span className="text-[10px]">({order.shippingZoneCode})</span>
                    </td>
                    <td className="px-3 py-2.5 font-bold text-[#0F1111]">
                      {formatMad(order.totalCentimes, "fr")}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${getOrderStatusBadgeClass(order.status)}`}
                      >
                        {getOrderStatusLabel(order.status, dict)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-bold ${getCodStatusBadgeClass(order.codStatus)}`}
                      >
                        {getCodStatusLabel(order.codStatus, dict)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-end">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Contacter via WhatsApp"
                          className="btn-whatsapp inline-flex items-center gap-1 rounded px-2 py-1 text-[11px]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                        <Link
                          href={`/admin/orders/${order.id}/slip`}
                          title="Bon de préparation"
                          className="btn-secondary inline-flex items-center rounded px-2 py-1 text-[11px]"
                        >
                          <Printer className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="btn-secondary rounded px-2.5 py-1 text-[11px] font-semibold"
                        >
                          Gérer
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
