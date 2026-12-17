"use client";

import Link from "next/link";
import {
  ChevronRight,
  CreditCard,
  Link2,
  Receipt,
  Sparkles,
  Truck,
} from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";

/**
 * Cada enlace con el permiso que pide su pagina (permisos v2). Sin el, el
 * enlace no se ensena: llevaria a /sin-acceso.
 */
const SECCIONES = [
  {
    permiso: "GET_SITIOS",
    href: "/admin/sitios",
    label: "Sitio publico con IA",
    desc: "Describe la pagina que quieres (landing o tienda) y la IA la arma.",
    icon: Sparkles,
  },
  {
    permiso: "GET_PAGOS",
    href: "/admin/ajustes/pagos",
    label: "Pasarelas de pago",
    desc: "Wompi, Bold y credenciales de cobro.",
    icon: CreditCard,
  },
  {
    permiso: "GET_FACTURACION_TIENDA",
    href: "/admin/ajustes/facturacion",
    label: "Facturacion en Lucia",
    desc: "Cada pedido pagado se registra solo en Lucia.",
    icon: Receipt,
  },
  {
    permiso: null,
    href: "/admin/ajustes/enlace",
    label: "Vender por enlace",
    desc: "URL publica de tu catalogo y el ID del catalogo de Meta para WhatsApp.",
    icon: Link2,
  },
] as const;

const PROXIMAMENTE = [
  { label: "Envios", desc: "Tarifas y zonas de entrega.", icon: Truck },
] as const;

export function AjustesAdmin({ permisos = null }: { permisos?: readonly string[] | null }) {
  // null: sin filtro (el dueno, o una prueba que no lo dice).
  const visibles = SECCIONES.filter((s) => s.permiso === null || permisos === null || permisos.includes(s.permiso));
  return (
    <AdminScroll>
      <AdminPageHeader
        title="Ajustes"
        description="Configuracion de tu tienda online."
      />

      <div className="mt-8 divide-y divide-border rounded-xl border border-border bg-background">
        {visibles.map((s) => (
          <Link
            key={s.href}
            href={s.href}
            className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-accent"
          >
            <div className="flex items-start gap-3">
              <s.icon className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
              <div>
                <p className="font-medium">{s.label}</p>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </Link>
        ))}
        {PROXIMAMENTE.map((s) => (
          <div
            key={s.label}
            className="flex items-center justify-between gap-4 px-5 py-4 opacity-60"
          >
            <div className="flex items-start gap-3">
              <s.icon className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
              <div>
                <p className="font-medium">{s.label}</p>
                <p className="text-sm text-muted-foreground">{s.desc}</p>
              </div>
            </div>
            <span className="text-xs text-muted-foreground">Proximamente</span>
          </div>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        Para cuenta, canales de atencion y equipo usa{" "}
        <Link href="/ajustes" className="text-foreground underline">
          Ajustes generales
        </Link>{" "}
        del menu principal.
      </p>
    </AdminScroll>
  );
}
