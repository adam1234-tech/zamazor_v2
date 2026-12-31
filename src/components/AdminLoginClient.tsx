"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { getCsrfHeader } from "@/lib/client-cookies";
import { useStore } from "@/components/StoreProvider";

export function AdminLoginClient({ nextPath = "/admin" }: { nextPath?: string }) {
  const router = useRouter();
  const { setUser } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const safeNext =
    nextPath.startsWith("/admin") && !nextPath.startsWith("/admin/login")
      ? nextPath
      : "/admin";

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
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
        setError(payload.error?.message ?? "Identifiants invalides.");
        return;
      }

      if (payload.user.role !== "ADMIN") {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: getCsrfHeader(),
        });
        setUser(null);
        setError("Ce compte ne dispose pas des droits administrateur.");
        return;
      }

      setUser(payload.user);
      router.push(safeNext);
      router.refresh();
    } catch (err: unknown) {
      console.error("[AdminLogin]", err);
      setError("Erreur réseau. Réessayez.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center px-4 py-12">
      <div className="w-full rounded-md border border-[#D5D9D9] bg-white p-7 shadow-xs">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#0F1111] text-[#FFD814]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-[#0F1111]">
            Zamazor Admin
          </h1>
          <p className="mt-1 text-xs text-[#565959]">
            Accès réservé aux administrateurs autorisés.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B12704]"
          >
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="mb-1 block text-xs font-semibold text-[#0F1111]"
            >
              Email administrateur
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              dir="ltr"
              className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1 block text-xs font-semibold text-[#0F1111]"
            >
              Mot de passe
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border border-[#D5D9D9] bg-white px-3 py-2 text-sm text-[#0F1111]"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="btn-primary flex w-full items-center justify-center gap-2 rounded-md py-2.5 text-sm font-bold"
          >
            <Lock className="h-4 w-4" />
            {busy ? "Vérification..." : "Se connecter"}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link
            href="/"
            className="text-xs font-medium text-[#007185] hover:text-[#C7511F]"
          >
            ← Retour à la boutique
          </Link>
        </div>
      </div>
    </div>
  );
}
