"use client";

import Link from "next/link";
import { Megaphone } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";

const SECCIONES = [
  { href: "/admin/marketing/campanas", label: "Campanas", desc: "Anuncios y promociones activas." },
  { href: "/admin/marketing/descuentos", label: "Descuentos", desc: "Reglas de precio automaticas." },
  { href: "/admin/marketing/cupones", label: "Cupones", desc: "Codigos de un solo uso o generales." },
  { href: "/admin/marketing/automatizaciones", label: "Automatizaciones", desc: "Flujos cuando alguien compra o abandona." },
];

export function MarketingAdmin() {
  return (
    <AdminScroll>
      <AdminPageHeader title="Marketing" description="Herramientas para vender mas." />

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {SECCIONES.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="rounded-xl border border-border bg-background px-5 py-4 transition-colors hover:bg-accent"
          >
            <div className="flex items-start gap-3">
              <Megaphone className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
              <div>
                <p className="font-medium">{s.label}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </AdminScroll>
  );
}
