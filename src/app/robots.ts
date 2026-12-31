import type { MetadataRoute } from "next";
import { PUBLIC_CONFIG } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = PUBLIC_CONFIG.appUrl.replace(/\/+$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api", "/account", "/checkout", "/order-confirmed"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
