import type { Metadata } from "next";
import { Inter, Noto_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { getRequestLocale, getDirection, getDictionary } from "@/lib/i18n";
import { getActiveCategories } from "@/lib/catalog";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PUBLIC_CONFIG } from "@/lib/env";
import { StoreProvider } from "@/components/StoreProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { Analytics } from "@vercel/analytics/next";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const notoArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(PUBLIC_CONFIG.appUrl),
  title: {
    default: "Zamazor — Marketplace au Maroc | Paiement à la livraison (COD)",
    template: "%s | Zamazor Maroc",
  },
  description:
    "Découvrez Zamazor : électronique, maison, beauté, mode, sport et auto au Maroc. Prix transparents en DH, livraison nationale rapide et paiement à la livraison avec confirmation WhatsApp.",
  openGraph: {
    type: "website",
    locale: "fr_MA",
    siteName: "Zamazor",
    title: "Zamazor — Votre marketplace de confiance au Maroc",
    description:
      "Livraison partout au Maroc, paiement à la livraison (COD) et confirmation rapide via WhatsApp.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zamazor — Marketplace Maroc",
    description: "Paiement à la livraison partout au Maroc.",
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [locale, categories, session] = await Promise.all([
    getRequestLocale(),
    getActiveCategories().catch((err: unknown) => {
      console.error("[RootLayout categories]", err);
      return [];
    }),
    getSession().catch((err: unknown) => {
      console.error("[RootLayout session]", err);
      return null;
    }),
  ]);

  const dir = getDirection(locale);
  const dict = getDictionary(locale);

  let initialWishlistIds: string[] = [];
  if (session) {
    const wishlistRows = await prisma.wishlistItem
      .findMany({
        where: { userId: session.user.id },
        select: { productId: true },
      })
      .catch((err: unknown) => {
        console.error("[RootLayout wishlist]", err);
        return [];
      });
    initialWishlistIds = wishlistRows.map((row) => row.productId);
  }

  const navCategories = categories.map((cat) => ({
    id: cat.id,
    slug: cat.slug,
    nameFr: cat.nameFr,
    nameAr: cat.nameAr,
    nameEn: cat.nameEn,
  }));

  const currentUser = session
    ? {
        id: session.user.id,
        fullName: session.user.fullName,
        email: session.user.email,
        role: session.user.role,
      }
    : null;

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${inter.variable} ${notoArabic.variable}`}
    >
      <body
        className={`flex min-h-screen flex-col bg-[#F7F8F8] text-[#0F1111] ${
          locale === "ar" ? "font-[var(--font-arabic)]" : "font-[var(--font-inter)]"
        }`}
      >
        <StoreProvider
          initialLocale={locale}
          initialDict={dict}
          initialUser={currentUser}
          initialWishlistIds={initialWishlistIds}
          freeShippingThresholdCentimes={PUBLIC_CONFIG.freeShippingThresholdCentimes}
        >
          <Header categories={navCategories} />
          <main className="flex-1">{children}</main>
          <Footer categories={navCategories} />
          <CartDrawer />
        </StoreProvider>
        <Analytics />
      </body>
    </html>
  );
}
