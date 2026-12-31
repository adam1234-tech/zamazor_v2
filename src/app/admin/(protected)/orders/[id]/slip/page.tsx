import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatMad } from "@/lib/money";
import { formatMoroccanPhoneDisplay } from "@/lib/morocco";
import { PrintButton } from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function AdminPackingSlipPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session || session.user.role !== Role.ADMIN) {
    redirect("/admin/login");
  }

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!order) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <div className="no-print flex items-center justify-between">
        <Link
          href={`/admin/orders/${order.id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#007185] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour à la commande
        </Link>
        <PrintButton />
      </div>

      {/* Courier-ready printable packing slip */}
      <article className="mx-auto max-w-2xl rounded-md border-2 border-[#0F1111] bg-white p-8 text-[#0F1111]">
        <header className="flex items-start justify-between border-b-2 border-[#0F1111] pb-4">
          <div>
            <p className="text-2xl font-black tracking-tight">ZAMAZOR.MA</p>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#565959]">
              Bon de livraison & préparation
            </p>
          </div>
          <div className="text-end">
            <p className="text-xs font-medium text-[#565959]">Référence</p>
            <p className="font-mono text-xl font-black">{order.code}</p>
            <p className="text-[11px] text-[#565959]">
              {new Date(order.createdAt).toLocaleDateString("fr-MA")}
            </p>
          </div>
        </header>

        <section className="mt-5 grid grid-cols-1 gap-4 border-b border-[#D5D9D9] pb-5 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#565959]">
              Destinataire
            </p>
            <p className="mt-1 text-base font-bold">{order.customerName}</p>
            <p className="text-sm font-bold" dir="ltr">
              {formatMoroccanPhoneDisplay(order.customerPhone)}
            </p>
            <p className="mt-1 text-sm">{order.streetAddress}</p>
            <p className="text-sm">{order.neighborhood}</p>
            <p className="text-sm font-bold uppercase">
              {order.city} — {order.shippingZoneCode}
            </p>
          </div>

          <div className="flex flex-col items-start justify-center rounded border-2 border-[#0F1111] bg-[#F7F8F8] p-4 sm:items-end sm:text-end">
            <p className="text-[11px] font-bold uppercase tracking-wider">
              Montant à encaisser (COD)
            </p>
            <p className="mt-1 text-2xl font-black">
              {formatMad(order.totalCentimes, "fr")}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[#565959]">
              Statut COD : {order.codStatus}
            </p>
          </div>
        </section>

        {order.deliveryNote && (
          <section className="mt-4 rounded border border-[#D5D9D9] bg-[#F7F8F8] px-3 py-2 text-xs">
            <strong>Instruction livreur :</strong> {order.deliveryNote}
          </section>
        )}

        <table className="mt-5 w-full text-xs">
          <thead className="border-b-2 border-[#0F1111]">
            <tr>
              <th className="py-2 text-start font-bold">SKU</th>
              <th className="py-2 text-start font-bold">Désignation</th>
              <th className="py-2 text-center font-bold">Qté</th>
              <th className="py-2 text-end font-bold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D5D9D9]">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="py-2.5 font-mono text-[11px]">
                  {item.skuSnapshot}
                </td>
                <td className="py-2.5">
                  <p className="font-semibold">{item.titleSnapshot}</p>
                  <p className="text-[11px] text-[#565959]">
                    {item.variantLabelSnapshot}
                  </p>
                </td>
                <td className="py-2.5 text-center text-sm font-bold">
                  {item.quantity}
                </td>
                <td className="py-2.5 text-end font-bold">
                  {formatMad(item.lineTotalCentimes, "fr")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <footer className="mt-6 space-y-1 border-t-2 border-[#0F1111] pt-4 text-xs">
          <div className="flex justify-between">
            <span>Sous-total</span>
            <span>{formatMad(order.subtotalCentimes, "fr")}</span>
          </div>
          {order.discountCentimes > 0 && (
            <div className="flex justify-between">
              <span>Remise ({order.couponCodeSnapshot ?? "PROMO"})</span>
              <span>-{formatMad(order.discountCentimes, "fr")}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span>Livraison</span>
            <span>
              {order.shippingCentimes === 0
                ? "Gratuite"
                : formatMad(order.shippingCentimes, "fr")}
            </span>
          </div>
          <div className="flex justify-between pt-2 text-base font-black">
            <span>TOTAL COD</span>
            <span>{formatMad(order.totalCentimes, "fr")}</span>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-8 pt-6 text-[11px] text-[#565959]">
            <div className="border-t border-[#0F1111] pt-1">
              Signature livreur
            </div>
            <div className="border-t border-[#0F1111] pt-1">
              Signature client (reçu conforme)
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
}
