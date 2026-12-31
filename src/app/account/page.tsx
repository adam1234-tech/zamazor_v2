import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AccountClient } from "@/components/AccountClient";

export const metadata: Metadata = {
  title: "Mon compte",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const session = await getSession();

  if (!session) {
    return (
      <AccountClient
        initialUser={null}
        initialOrders={[]}
        initialAddresses={[]}
      />
    );
  }

  const [orders, addresses] = await Promise.all([
    prisma.order.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { _count: { select: { items: true } } },
    }),
    prisma.address.findMany({
      where: { userId: session.user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        label: true,
        fullName: true,
        phoneNormalized: true,
        city: true,
        neighborhood: true,
        street: true,
        notes: true,
        isDefault: true,
      },
    }),
  ]);

  return (
    <AccountClient
      initialUser={session.user}
      initialOrders={orders.map((order) => ({
        id: order.id,
        code: order.code,
        status: order.status,
        codStatus: order.codStatus,
        totalCentimes: order.totalCentimes,
        city: order.city,
        createdAt: order.createdAt.toISOString(),
        itemCount: order._count.items,
      }))}
      initialAddresses={addresses}
    />
  );
}
