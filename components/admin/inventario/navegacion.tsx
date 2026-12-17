import Link from "next/link";

import { cn } from "@/lib/utils";

const SECCIONES = [
  { href: "/admin/inventario", label: "Productos" },
  { href: "/admin/inventario/ubicaciones", label: "Ubicaciones" },
  { href: "/admin/inventario/traslados", label: "Traslados" },
  { href: "/admin/inventario/importaciones", label: "Importaciones" },
  { href: "/admin/inventario/movimientos", label: "Movimientos" },
  { href: "/admin/inventario/despacho", label: "Reglas de despacho" },
] as const;

/** Solo con la autorizacion de la plataforma y el permiso de consultarlas (lo decide la pagina en el servidor). */
const DESPACHO = "/admin/inventario/despacho";

/**
 * Las secciones de Tienda > Inventario. Son enlaces (cada una es su pagina):
 * se puede abrir una en otra pestana y el boton de atras vuelve a la anterior.
 */
export function NavegacionDeInventario({
  actual,
  conDespacho = false,
}: {
  actual: (typeof SECCIONES)[number]["href"];
  /** Si se ofrece Reglas de despacho (modulo DISPATCH autorizado y permiso de consultarlas). */
  conDespacho?: boolean;
}) {
  const secciones = SECCIONES.filter((s) => s.href !== DESPACHO || conDespacho || actual === DESPACHO);
  return (
    <nav aria-label="Secciones de inventario" className="mt-4 flex gap-1 overflow-x-auto border-b border-border">
      {secciones.map((s) => (
        <Link
          key={s.href}
          href={s.href}
          aria-current={s.href === actual ? "page" : undefined}
          className={cn(
            "relative -mb-px whitespace-nowrap px-3 pb-2.5 pt-1 text-sm font-medium transition-colors",
            s.href === actual
              ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {s.label}
        </Link>
      ))}
    </nav>
  );
}
