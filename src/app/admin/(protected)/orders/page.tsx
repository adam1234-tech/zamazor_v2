import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Prisma, Role } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { codCollectionStatusSchema, orderStatusSchema } from "@/lib/validation";
import { AdminOrdersClient } from "@/components/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session || session.user.role !== Role.ADMIN) {
    redirect("/admin/login");
  }

  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const statusParsed = orderStatusSchema.safeParse(
    typeof sp.status === "string" ? sp.status : undefined,
  );
  const codParsed = codCollectionStatusSchema.safeParse(
    typeof sp.codStatus === "string" ? sp.codStatus : undefined,
  );

  const where: Prisma.OrderWhereInput = {};
  if (statusParsed.success) where.status = statusParsed.data;
  if (codParsed.success) where.codStatus = codParsed.data;
  if (q) {
    where.OR = [
      { code: { contains: q, mode: "insensitive" } },
      { customerName: { contains: q, mode: "insensitive" } },
      { customerPhone: { contains: q, mode: "insensitive" } },
      { city: { contains: q, mode: "insensitive" } },
    ];
  }

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { _count: { select: { items: true } } },
    }),
  ]);

  return (
    <Suspense
      fallback={
        <div className="h-96 animate-pulse rounded-md border border-[#D5D9D9] bg-white" />
      }
    >
      <AdminOrdersClient
        total={total}
        orders={orders.map((o) => ({
          id: o.id,
          code: o.code,
          customerName: o.customerName,
          customerPhone: o.customerPhone,
          city: o.city,
          shippingZoneCode: o.shippingZoneCode,
          status: o.status,
          codStatus: o.codStatus,
          paymentMethod: o.paymentMethod,
          totalCentimes: o.totalCentimes,
          itemCount: o._count.items,
          createdAt: o.createdAt.toISOString(),
        }))}
      />
    </Suspense>
  );
}
