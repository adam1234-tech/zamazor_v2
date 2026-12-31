"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingBag,
  Store,
} from "lucide-react";
import { getCsrfHeader } from "@/lib/client-cookies";
import { useStore } from "@/components/StoreProvider";

const NAV_ITEMS = [
  { href: "/admin", label: "Vue d'ensemble", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Produits", icon: Package, exact: false },
  { href: "/admin/orders", label: "Commandes", icon: ShoppingBag, exact: false },
] as const;

export function AdminShell({
  adminName,
  adminEmail,
  children,
}: {
  adminName: string;
  adminEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { setUser } = useStore();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: getCsrfHeader(),
      });
      setUser(null);
      router.push("/admin/login");
      router.refresh();
    } catch (err: unknown) {
      console.error("[AdminShell logout]", err);
    }
  };

  return (
    <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-12">
      <aside className="no-print lg:col-span-2">
        <div className="sticky top-28 space-y-4 rounded-md border border-[#D5D9D9] bg-white p-4">
          <div className="border-b border-[#EAEDED] pb-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#007185]">
              Back-Office
            </p>
            <p className="truncate text-sm font-bold text-[#0F1111]">
              {adminName}
            </p>
            <p className="truncate text-[11px] text-[#565959]">{adminEmail}</p>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#0F1111] text-white"
                      : "text-[#0F1111] hover:bg-[#F7F8F8]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="space-y-1 border-t border-[#EAEDED] pt-3">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-[#565959] hover:bg-[#F7F8F8] hover:text-[#0F1111]"
            >
              <Store className="h-4 w-4" />
              <span>Boutique</span>
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-[#B12704] hover:bg-[#FEF2F2]"
            >
              <LogOut className="h-4 w-4" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 lg:col-span-10">{children}</div>
    </div>
  );
}
