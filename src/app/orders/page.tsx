import type { Metadata } from "next";
import { OrderLookupClient } from "@/components/OrderLookupClient";

export const metadata: Metadata = {
  title: "Suivre ma commande",
};

export const dynamic = "force-dynamic";

export default async function OrdersLookupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const code = typeof sp.code === "string" ? sp.code.toUpperCase() : "";
  return <OrderLookupClient initialCode={code} />;
}
