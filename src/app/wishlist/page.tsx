import { queryCatalog } from "@/lib/catalog";
import { WishlistPageClient } from "@/components/WishlistPageClient";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const catalog = await queryCatalog({ page: 1, pageSize: 48, sort: "popular" });
  return <WishlistPageClient allProducts={catalog.items} />;
}
