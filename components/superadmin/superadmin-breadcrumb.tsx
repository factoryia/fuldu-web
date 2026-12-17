"use client";

import { usePathname } from "next/navigation";
import { LayoutGrid } from "lucide-react";

const sections = [
  {
    match: (pathname: string) => pathname === "/plataforma" || pathname.startsWith("/plataforma/"),
    label: "Dashboard",
  },
  {
    match: (pathname: string) => pathname === "/negocios" || pathname.startsWith("/negocios/"),
    label: "Customers",
  },
  {
    match: (pathname: string) =>
      pathname === "/superadmin/soporte" || pathname.startsWith("/superadmin/soporte/"),
    label: "Support",
  },
  {
    match: (pathname: string) =>
      pathname === "/superadmin/planes" || pathname.startsWith("/superadmin/planes/"),
    label: "Plans",
  },
  {
    match: (pathname: string) =>
      pathname === "/superadmin/accesos" || pathname.startsWith("/superadmin/accesos/"),
    label: "Access log",
  },
  {
    match: (pathname: string) =>
      pathname === "/superadmin/administradores" ||
      pathname.startsWith("/superadmin/administradores/"),
    label: "Super admins",
  },
] as const;

export function SuperadminBreadcrumb() {
  const pathname = usePathname();
  const active = sections.find((s) => s.match(pathname))?.label ?? "Overview";

  return (
    <div className="flex items-center gap-2 text-[14px]">
      <LayoutGrid className="size-4 text-[var(--sa-text-tertiary)]" aria-hidden strokeWidth={1.7} />
      <span className="text-[var(--sa-text-tertiary)]">Overview</span>
      <span className="text-[var(--sa-chart-gray)]">/</span>
      <span className="text-[var(--sa-text-primary)] font-semibold">{active}</span>
    </div>
  );
}

