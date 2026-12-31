import { notFound, redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminOrderDetailClient } from "@/components/AdminOrderDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({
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
    include: {
      items: true,
      auditLogs: {
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { fullName: true } } },
      },
    },
  });

  if (!order) {
    notFound();
  }

  return (
    <AdminOrderDetailClient
      order={{
        id: order.id,
        code: order.code,
        status: order.status,
        codStatus: order.codStatus,
        paymentMethod: order.paymentMethod,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail,
        city: order.city,
        neighborhood: order.neighborhood,
        streetAddress: order.streetAddress,
        deliveryNote: order.deliveryNote,
        shippingZoneCode: order.shippingZoneCode,
        subtotalCentimes: order.subtotalCentimes,
        discountCentimes: order.discountCentimes,
        couponCodeSnapshot: order.couponCodeSnapshot,
        shippingCentimes: order.shippingCentimes,
        totalCentimes: order.totalCentimes,
        createdAt: order.createdAt.toISOString(),
        items: order.items.map((item) => ({
          id: item.id,
          titleSnapshot: item.titleSnapshot,
          variantLabelSnapshot: item.variantLabelSnapshot,
          skuSnapshot: item.skuSnapshot,
          quantity: item.quantity,
          unitPriceCentimes: item.unitPriceCentimes,
          lineTotalCentimes: item.lineTotalCentimes,
        })),
        auditLogs: order.auditLogs.map((log) => ({
          id: log.id,
          actorRole: log.actorRole,
          actorName: log.actor?.fullName ?? null,
          fromStatus: log.fromStatus,
          toStatus: log.toStatus,
          fromCodStatus: log.fromCodStatus,
          toCodStatus: log.toCodStatus,
          note: log.note,
          createdAt: log.createdAt.toISOString(),
        })),
      }}
    />
  );
}
