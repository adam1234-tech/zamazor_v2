import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { AdminShell } from "@/components/AdminShell";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s | Zamazor Admin" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session || session.user.role !== Role.ADMIN) {
    redirect("/admin/login");
  }

  return (
    <AdminShell adminName={session.user.fullName} adminEmail={session.user.email}>
      {children}
    </AdminShell>
  );
}
