import { can, type Access } from "@/lib/permissions";
import { cn } from "@/lib/utils";

import { urlDeAnalitica, type Periodo } from "./period-nav";

/**
 * Las pestanas de una pantalla de analitica, como enlaces: cada una es su
 * propia pagina (se carga solo lo que se ve) y el periodo viaja con ella.
 */
export function SeccionesDeAnalitica({
  secciones,
  actual,
  dias,
}: {
  secciones: { href: string; nombre: string }[];
  actual: string;
  dias: Periodo;
}) {
  return (
    <nav className="mb-6 flex gap-1 border-b border-border" aria-label="Secciones de la analitica">
      {secciones.map((s) => (
        <a
          key={s.href}
          href={urlDeAnalitica(s.href, dias)}
          aria-current={s.href === actual ? "page" : undefined}
          className={cn(
            "relative -mb-px px-3 pb-2.5 pt-1 text-sm font-medium transition-colors",
            s.href === actual
              ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {s.nombre}
        </a>
      ))}
    </nav>
  );
}

/** Las de /analitica: la atencion de la bandeja y los agentes de IA. */
export const SECCIONES_DE_LA_BANDEJA = [
  { href: "/analitica", nombre: "Atencion" },
  { href: "/analitica/agentes", nombre: "Agentes IA" },
];

/**
 * Las de /admin/analitica: las ventas y el inventario de la Tienda, solo las
 * que quien mira puede abrir (cada una pide su permiso).
 */
export function seccionesDeLaTienda(access: Access) {
  return [
    ...(can(access, "GET_VENTAS") ? [{ href: "/admin/analitica", nombre: "Ventas" }] : []),
    ...(can(access, "GET_INVENTARIO") ? [{ href: "/admin/analitica/inventario", nombre: "Inventario" }] : []),
  ];
}
