"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CodCollectionStatus, OrderStatus } from "@prisma/client";
import {
  LogOut,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { formatMad } from "@/lib/money";
import { MOROCCAN_CITIES } from "@/lib/morocco";
import { getCsrfHeader } from "@/lib/client-cookies";
import {
  getCodStatusBadgeClass,
  getCodStatusLabel,
  getOrderStatusBadgeClass,
  getOrderStatusLabel,
} from "@/lib/order-labels";
import { useStore } from "@/components/StoreProvider";
import type { SavedAddressOption } from "@/components/CheckoutClient";

interface AccountOrderDTO {
  id: string;
  code: string;
  status: OrderStatus;
  codStatus: CodCollectionStatus;
  totalCentimes: number;
  city: string;
  createdAt: string;
  itemCount: number;
}

export function AccountClient({
  initialUser,
  initialOrders,
  initialAddresses,
}: {
  initialUser: {
    id: string;
    email: string;
    fullName: string;
    phoneNormalized: string | null;
    role: "CUSTOMER" | "ADMIN";
  } | null;
  initialOrders: AccountOrderDTO[];
  initialAddresses: SavedAddressOption[];
}) {
  const router = useRouter();
  const { dict, locale, setUser, notify } = useStore();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [addresses, setAddresses] = useState(initialAddresses);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState("Domicile");
  const [addrFullName, setAddrFullName] = useState(initialUser?.fullName ?? "");
  const [addrPhone, setAddrPhone] = useState(initialUser?.phoneNormalized ?? "");
  const [addrCity, setAddrCity] = useState("Casablanca");
  const [addrNeighborhood, setAddrNeighborhood] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrBusy, setAddrBusy] = useState(false);

  const handleAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { email, password }
          : {
              fullName,
              email,
              password,
              phone: phone.trim() || undefined,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = (await res.json()) as {
        user?: {
          id: string;
          email: string;
          fullName: string;
          role: "CUSTOMER" | "ADMIN";
        };
        error?: { message?: string };
      };
      if (!res.ok || !payload.user) {
        setAuthError(payload.error?.message ?? "Authentification impossible.");
        return;
      }
      setUser(payload.user);
      router.refresh();
    } catch (err: unknown) {
      console.error("[Account auth]", err);
      setAuthError("Erreur réseau.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: getCsrfHeader(),
      });
      setUser(null);
      router.refresh();
    } catch (err: unknown) {
      console.error("[Account logout]", err);
      notify("Erreur lors de la déconnexion.", "error");
    }
  };

  const handleAddAddress = async (event: React.FormEvent) => {
    event.preventDefault();
    setAddrBusy(true);
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getCsrfHeader() },
        body: JSON.stringify({
          label: addrLabel,
          fullName: addrFullName,
          phone: addrPhone,
          city: addrCity,
          neighborhood: addrNeighborhood,
          street: addrStreet,
          isDefault: addresses.length === 0,
        }),
      });
      const payload = (await res.json()) as {
        address?: SavedAddressOption;
        error?: { message?: string };
      };
      if (!res.ok || !payload.address) {
        notify(payload.error?.message ?? "Adresse invalide.", "error");
        return;
      }
      setAddresses((prev) => [payload.address!, ...prev]);
      setShowAddressForm(false);
      setAddrNeighborhood("");
      setAddrStreet("");
      notify("Adresse enregistrée.", "success");
    } catch (err: unknown) {
      console.error("[Add address]", err);
      notify("Erreur réseau.", "error");
    } finally {
      setAddrBusy(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      const res = await fetch("/api/account/addresses", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", ...getCsrfHeader() },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) {
        notify("Impossible de supprimer l'adresse.", "error");
        return;
      }
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (err: unknown) {
      console.error("[Delete address]", err);
      notify("Erreur réseau.", "error");
    }
  };

  if (!initialUser) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <div className="rounded-md border border-[#D5D9D9] bg-white p-6">
          <div className="mb-5 grid grid-cols-2 rounded-md border border-[#D5D9D9] bg-[#F7F8F8] p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setAuthError(null);
              }}
              className={`rounded py-2 ${
                mode === "login"
                  ? "bg-white text-[#0F1111] shadow-xs"
                  : "text-[#565959]"
              }`}
            >
              {dict.account.loginTitle}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setAuthError(null);
              }}
              className={`rounded py-2 ${
                mode === "register"
                  ? "bg-white text-[#0F1111] shadow-xs"
                  : "text-[#565959]"
              }`}
            >
              {dict.account.registerTitle}
            </button>
          </div>

          {authError && (
            <p className="mb-4 rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B12704]">
              {authError}
            </p>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {mode === "register" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    {dict.account.fullName}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-md border border-[#D5D9D9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    {dict.account.phone} (optionnel)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0612345678"
                    dir="ltr"
                    className="w-full rounded-md border border-[#D5D9D9] px-3 py-2 text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold">
                {dict.account.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                dir="ltr"
                className="w-full rounded-md border border-[#D5D9D9] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                {dict.account.password}
              </label>
              <input
                type="password"
                required
                minLength={mode === "register" ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-md border border-[#D5D9D9] px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="btn-primary w-full rounded-full py-2.5 text-sm font-bold"
            >
              {authBusy
                ? dict.common.loading
                : mode === "login"
                  ? dict.account.loginTitle
                  : dict.account.registerTitle}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#565959]">
            Vous avez commandé sans compte ?{" "}
            <Link
              href="/orders"
              className="font-semibold text-[#007185] hover:text-[#C7511F]"
            >
              {dict.common.trackOrder}
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5D9D9] pb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1111]">
            {dict.account.title}
          </h1>
          <p className="text-sm text-[#565959]">
            {initialUser.fullName} · {initialUser.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {initialUser.role === "ADMIN" && (
            <Link
              href="/admin"
              className="btn-primary inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-bold"
            >
              <ShieldCheck className="h-4 w-4" />
              {dict.common.admin}
            </Link>
          )}
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="btn-secondary inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold"
          >
            <LogOut className="h-4 w-4" />
            {dict.common.signOut}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Order History */}
        <section className="rounded-md border border-[#D5D9D9] bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2 border-b border-[#EAEDED] pb-2">
            <Package className="h-4 w-4 text-[#007185]" />
            <h2 className="text-base font-bold text-[#0F1111]">
              {dict.account.orderHistory} ({initialOrders.length})
            </h2>
          </div>

          {initialOrders.length === 0 ? (
            <p className="py-8 text-center text-sm text-[#565959]">
              {dict.account.noOrders}
            </p>
          ) : (
            <ul className="divide-y divide-[#EAEDED]">
              {initialOrders.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <Link
                      href={`/order-confirmed/${encodeURIComponent(order.code)}`}
                      className="font-mono font-bold text-[#007185] hover:underline"
                    >
                      {order.code}
                    </Link>
                    <p className="text-xs text-[#565959]">
                      {new Date(order.createdAt).toLocaleDateString("fr-MA")} ·{" "}
                      {order.city} · {order.itemCount} article(s)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${getOrderStatusBadgeClass(order.status)}`}
                    >
                      {getOrderStatusLabel(order.status, dict)}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${getCodStatusBadgeClass(order.codStatus)}`}
                    >
                      {getCodStatusLabel(order.codStatus, dict)}
                    </span>
                    <span className="font-bold text-[#0F1111]">
                      {formatMad(order.totalCentimes, locale)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Saved Addresses */}
        <section className="rounded-md border border-[#D5D9D9] bg-white p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between border-b border-[#EAEDED] pb-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#007185]" />
              <h2 className="text-base font-bold text-[#0F1111]">
                {dict.account.savedAddresses}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowAddressForm((v) => !v)}
              className="btn-secondary inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Ajouter
            </button>
          </div>

          {showAddressForm && (
            <form
              onSubmit={handleAddAddress}
              className="mb-4 space-y-2.5 rounded border border-[#EAEDED] bg-[#F7F8F8] p-3 text-xs"
            >
              <input
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (Domicile, Bureau...)"
                className="w-full rounded border border-[#D5D9D9] bg-white px-2.5 py-1.5"
              />
              <input
                required
                value={addrFullName}
                onChange={(e) => setAddrFullName(e.target.value)}
                placeholder="Nom complet"
                className="w-full rounded border border-[#D5D9D9] bg-white px-2.5 py-1.5"
              />
              <input
                required
                type="tel"
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="0612345678"
                className="w-full rounded border border-[#D5D9D9] bg-white px-2.5 py-1.5"
              />
              <select
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                className="w-full rounded border border-[#D5D9D9] bg-white px-2.5 py-1.5"
              >
                {MOROCCAN_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                required
                value={addrNeighborhood}
                onChange={(e) => setAddrNeighborhood(e.target.value)}
                placeholder="Quartier"
                className="w-full rounded border border-[#D5D9D9] bg-white px-2.5 py-1.5"
              />
              <input
                required
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                placeholder="Adresse complète"
                className="w-full rounded border border-[#D5D9D9] bg-white px-2.5 py-1.5"
              />
              <button
                type="submit"
                disabled={addrBusy}
                className="btn-primary w-full rounded py-1.5 font-bold"
              >
                {addrBusy ? "..." : dict.common.save}
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#565959]">
              Aucune adresse enregistrée.
            </p>
          ) : (
            <ul className="space-y-3">
              {addresses.map((addr) => (
                <li
                  key={addr.id}
                  className="flex items-start justify-between gap-3 rounded border border-[#EAEDED] bg-[#F7F8F8] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0F1111]">
                      {addr.label} · {addr.city}
                    </p>
                    <p className="text-[#565959]">
                      {addr.fullName} ({addr.phoneNormalized})
                    </p>
                    <p className="text-[#565959]">
                      {addr.street}, {addr.neighborhood}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAddress(addr.id)}
                    aria-label="Supprimer"
                    className="text-[#565959] hover:text-[#B12704]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
