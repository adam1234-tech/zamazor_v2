import Link from "next/link";
import { redirect } from "next/navigation";
import { CodCollectionStatus, OrderStatus, Role } from "@prisma/client";
import {
  AlertTriangle,
  Banknote,
  Clock,
  ShoppingBag,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDictionary, getRequestLocale } from "@/lib/i18n";
import { formatMad } from "@/lib/money";
import {
  getCodStatusBadgeClass,
  getCodStatusLabel,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from "@/lib/order-labels";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getSession();
  if (!session || session.user.role !== Role.ADMIN) {
    redirect("/admin/login");
  }

  const [
    locale,
    totalOrders,
    pendingOrders,
    revenueAgg,
    collectedAgg,
    recentOrders,
    lowStockVariants,
  ] = await Promise.all([
    getRequestLocale(),
    prisma.order.count(),
    prisma.order.count({ where: { status: OrderStatus.PENDING } }),
    prisma.order.aggregate({
      where: { status: { not: OrderStatus.CANCELLED } },
      _sum: { totalCentimes: true },
    }),
    prisma.order.aggregate({
      where: { codStatus: CodCollectionStatus.COLLECTED },
      _sum: { totalCentimes: true },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { _count: { select: { items: true } } },
    }),
    prisma.productVariant.findMany({
      where: {
        isActive: true,
        product: { isArchived: false },
        stockQty: { lte: 5 },
      },
      orderBy: { stockQty: "asc" },
      take: 8,
      include: { product: { select: { titleFr: true, slug: true } } },
    }),
  ]);

  const dict = getDictionary(locale);
  const totalRevenue = revenueAgg._sum.totalCentimes ?? 0;
  const collectedRevenue = collectedAgg._sum.totalCentimes ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5D9D9] pb-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1111]">
            Tableau de bord Zamazor
          </h1>
          <p className="text-xs text-[#565959]">
            Suivi en temps réel des commandes COD, revenus MAD et niveaux de stock.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/orders?status=PENDING"
            className="btn-secondary rounded-md px-3 py-1.5 text-xs font-semibold"
          >
            À confirmer ({pendingOrders})
          </Link>
          <Link
            href="/admin/products"
            className="btn-primary rounded-md px-3 py-1.5 text-xs font-bold"
          >
            Gérer le catalogue
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-[#D5D9D9] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#565959]">
              Chiffre d&apos;affaires (MAD)
            </span>
            <Banknote className="h-4 w-4 text-[#067D62]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F1111]">
            {formatMad(totalRevenue, "fr")}
          </p>
          <p className="mt-1 text-[11px] text-[#067D62]">
            Encaissé COD : {formatMad(collectedRevenue, "fr")}
          </p>
        </div>

        <div className="rounded-md border border-[#D5D9D9] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#565959]">
              Commandes totales
            </span>
            <ShoppingBag className="h-4 w-4 text-[#007185]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#0F1111]">
            {totalOrders}
          </p>
          <Link
            href="/admin/orders"
            className="mt-1 inline-block text-[11px] font-medium text-[#007185] hover:underline"
          >
            Voir toutes les commandes →
          </Link>
        </div>

        <div className="rounded-md border border-[#D5D9D9] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#565959]">
              COD en attente
            </span>
            <Clock className="h-4 w-4 text-[#B45309]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#B45309]">
            {pendingOrders}
          </p>
          <Link
            href="/admin/orders?status=PENDING"
            className="mt-1 inline-block text-[11px] font-medium text-[#007185] hover:underline"
          >
            Confirmer via WhatsApp →
          </Link>
        </div>

        <div className="rounded-md border border-[#D5D9D9] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#565959]">
              Alertes stock bas
            </span>
            <AlertTriangle className="h-4 w-4 text-[#B12704]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#B12704]">
            {lowStockVariants.length}
          </p>
          <Link
            href="/admin/products"
            className="mt-1 inline-block text-[11px] font-medium text-[#007185] hover:underline"
          >
            Réapprovisionner →
          </Link>
        </div>
      </div>

      {/* Recent Orders + Low Stock Alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-md border border-[#D5D9D9] bg-white lg:col-span-8">
          <div className="flex items-center justify-between border-b border-[#EAEDED] bg-[#F7F8F8] px-4 py-3">
            <h2 className="text-sm font-bold text-[#0F1111]">
              Dernières commandes
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs font-medium text-[#007185] hover:underline"
            >
              Tout voir
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-xs">
              <thead className="border-b border-[#EAEDED] text-[#565959]">
                <tr>
                  <th className="px-4 py-2 text-start font-semibold">Code</th>
                  <th className="px-4 py-2 text-start font-semibold">Client</th>
                  <th className="px-4 py-2 text-start font-semibold">Statut</th>
                  <th className="px-4 py-2 text-start font-semibold">COD</th>
                  <th className="px-4 py-2 text-end font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEDED]">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#F7F8F8]">
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-mono font-bold text-[#007185] hover:underline"
                      >
                        {order.code}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-[#0F1111]">
                        {order.customerName}
                      </p>
                      <p className="text-[11px] text-[#565959]">{order.city}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getOrderStatusBadgeClass(order.status)}`}
                      >
                        {getOrderStatusLabel(order.status, dict)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getCodStatusBadgeClass(order.codStatus)}`}
                      >
                        {getCodStatusLabel(order.codStatus, dict)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-end font-bold text-[#0F1111]">
                      {formatMad(order.totalCentimes, "fr")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="overflow-hidden rounded-md border border-[#D5D9D9] bg-white lg:col-span-4">
          <div className="border-b border-[#EAEDED] bg-[#F7F8F8] px-4 py-3">
            <h2 className="text-sm font-bold text-[#0F1111]">
              Variantes en stock bas / rupture
            </h2>
          </div>
          <ul className="divide-y divide-[#EAEDED] text-xs">
            {lowStockVariants.length === 0 ? (
              <li className="px-4 py-6 text-center text-[#565959]">
                Aucune alerte de stock.
              </li>
            ) : (
              lowStockVariants.map((variant) => (
                <li
                  key={variant.id}
                  className="flex items-center justify-between gap-2 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#0F1111]">
                      {variant.product.titleFr}
                    </p>
                    <p className="font-mono text-[10px] text-[#565959]">
                      {variant.sku} · {variant.label}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded px-2 py-0.5 font-bold ${
                      variant.stockQty === 0
                        ? "bg-[#FEF2F2] text-[#B12704]"
                        : "bg-[#FFFBEB] text-[#B45309]"
                    }`}
                  >
                    {variant.stockQty} restant
                  </span>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
