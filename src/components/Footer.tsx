"use client";

import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { PUBLIC_CONFIG } from "@/lib/env";
import { pickLocalized } from "@/lib/i18n/client";
import { useStore } from "@/components/StoreProvider";
import type { NavCategory } from "@/components/Header";

export function Footer({ categories }: { categories: NavCategory[] }) {
  const { dict, locale } = useStore();
  const whatsappUrl = PUBLIC_CONFIG.whatsappMerchantNumber
    ? `https://wa.me/${PUBLIC_CONFIG.whatsappMerchantNumber}?text=${encodeURIComponent(
        "Bonjour Zamazor, j'ai une question concernant une commande.",
      )}`
    : null;

  return (
    <footer className="no-print mt-12 border-t border-[#D5D9D9] bg-white">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded bg-[#0F1111] text-xs font-black text-[#FFD814]">
              Z
            </span>
            <span className="text-base font-extrabold text-[#0F1111]">
              {dict.common.brand}
            </span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[#565959]">
            {dict.footer.aboutText}
          </p>
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-whatsapp mt-4 inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs"
            >
              <MessageCircle className="h-4 w-4" />
              {dict.nav.whatsappSupport}
            </a>
          )}
        </div>

        <div>
          <h3 className="text-sm font-bold text-[#0F1111]">
            {dict.footer.shopTitle}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[#565959]">
            <li>
              <Link href="/products" className="hover:text-[#007185]">
                {dict.nav.catalog}
              </Link>
            </li>
            <li>
              <Link href="/products?deals=true" className="hover:text-[#007185]">
                {dict.nav.deals}
              </Link>
            </li>
            {categories.slice(0, 4).map((cat) => (
              <li key={cat.id}>
                <Link
                  href={`/category/${cat.slug}`}
                  className="hover:text-[#007185]"
                >
                  {pickLocalized(cat, "name", locale)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-[#0F1111]">
            {dict.footer.supportTitle}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[#565959]">
            <li>
              <Link href="/orders" className="hover:text-[#007185]">
                {dict.common.trackOrder}
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-[#007185]">
                {dict.common.account}
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="hover:text-[#007185]">
                {dict.common.wishlist}
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="hover:text-[#007185]">
                {dict.cart.proceedToCheckout}
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold text-[#0F1111]">
            {dict.footer.deliveryZonesTitle}
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-[#565959]">
            <li>
              <span className="font-semibold text-[#0F1111]">Zone 1 (25.00 DH) :</span>{" "}
              Casablanca, Rabat, Salé, Temara, Meknès, Fès, Tanger, Marrakech, Kénitra
            </li>
            <li>
              <span className="font-semibold text-[#0F1111]">Zone 2 (35.00 DH) :</span>{" "}
              Agadir, Oujda, Tétouan, El Jadida, Safi, Mohammedia, Beni Mellal, Nador, Khouribga, Settat
            </li>
            <li>
              <span className="font-semibold text-[#0F1111]">Zone 3 (45.00 DH) :</span>{" "}
              Autres villes du Maroc
            </li>
            <li className="font-semibold text-[#067D62]">
              {dict.nav.freeShippingBanner}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#EAEDED] bg-[#F7F8F8]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-[#565959]">
          <p>
            © {new Date().getFullYear()} {dict.common.brand} Maroc.{" "}
            {dict.footer.copyright}
          </p>
          <p>MAD (DH) · Cash on Delivery (COD) · Code promo : ZAMAZOR10</p>
        </div>
      </div>
    </footer>
  );
}
