import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { AdminLoginClient } from "@/components/AdminLoginClient";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [session, sp] = await Promise.all([getSession(), searchParams]);
  if (session && session.user.role === Role.ADMIN) {
    redirect("/admin");
  }
  const nextPath = typeof sp.next === "string" ? sp.next : "/admin";
  return <AdminLoginClient nextPath={nextPath} />;
}
