"use client";

import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminShellBody } from "@/components/admin/admin-scroll";

export function AdminChrome({
  brandName,
  logoUrl,
  sidebarContraido = false,
  children,
}: {
  brandName: string;
  logoUrl?: string | null;
  /** Si el sidebar de Tienda arranca contraido (cookie, ver lib/admin/sidebar). */
  sidebarContraido?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <AdminSidebar brandName={brandName} logoUrl={logoUrl} contraidoInicial={sidebarContraido} />
      <AdminShellBody>{children}</AdminShellBody>
    </>
  );
}
