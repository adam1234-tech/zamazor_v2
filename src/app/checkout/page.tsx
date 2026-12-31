import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CheckoutClient, type SavedAddressOption } from "@/components/CheckoutClient";

export const metadata: Metadata = {
  title: "Finaliser la commande (COD)",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const session = await getSession();
  let savedAddresses: SavedAddressOption[] = [];

  if (session) {
    savedAddresses = await prisma.address.findMany({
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
    });
  }

  return (
    <CheckoutClient
      initialUser={
        session
          ? {
              fullName: session.user.fullName,
              email: session.user.email,
              phone: session.user.phoneNormalized,
            }
          : null
      }
      savedAddresses={savedAddresses}
    />
  );
}
