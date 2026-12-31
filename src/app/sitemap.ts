import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";
import { PUBLIC_CONFIG } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = PUBLIC_CONFIG.appUrl.replace(/\/+$/, "");

  const [categories, products] = await Promise.all([
    prisma.category
      .findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
      })
      .catch((err: unknown) => {
        console.error("[sitemap categories]", err);
        return [];
      }),
    prisma.product
      .findMany({
        where: { isActive: true, isArchived: false },
        select: { slug: true, updatedAt: true },
      })
      .catch((err: unknown) => {
        console.error("[sitemap products]", err);
        return [];
      }),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/orders`, changeFrequency: "monthly", priority: 0.4 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${baseUrl}/category/${cat.slug}`,
    lastModified: cat.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${baseUrl}/products/${product.slug}`,
    lastModified: product.updatedAt,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
