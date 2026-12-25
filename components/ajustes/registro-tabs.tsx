import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Las dos pestanas del Registro: Actividad y Accesos.
 *
 * <b>Enlaces y no estado del navegador.</b> Cada pestana trae sus propias filas
 * del servidor -son dos tablas distintas- y un `useState` obligaria a pedir las
 * dos siempre para ensenar una. Ademas asi la pestana vive en la URL: se puede
 * compartir, sobrevive a recargar y el boton de atras hace lo que se espera.
 *
 * Se conserva `page` fuera del enlace a proposito: cada pestana empieza por su
 * primera pagina. Llegar a Accesos en la pagina 7 porque asi quedo Actividad
 * ensenaria una lista vacia sin explicar por que.
 */
export function RegistroTabs({ activa }: { activa: Vista }) {
  return (
    <div className="flex flex-wrap gap-1" role="tablist" aria-label="Secciones del registro">
      {PESTANAS.map((p) => (
        <Link
          key={p.id}
          href={p.id === "actividad" ? "/ajustes/registro" : `/ajustes/registro?vista=${p.id}`}
          role="tab"
          aria-selected={activa === p.id}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
            activa === p.id
              ? "bg-primary-solid text-primary-foreground"
              : "text-muted-foreground hover:bg-accent",
          )}
        >
          {p.label}
        </Link>
      ))}
    </div>
  );
}

export type Vista = "actividad" | "accesos";

const PESTANAS: { id: Vista; label: string }[] = [
  { id: "actividad", label: "Actividad" },
  { id: "accesos", label: "Accesos" },
];

/** La pestana pedida, o Actividad si viene cualquier otra cosa en la URL. */
export function vistaDe(valor: string | undefined): Vista {
  return valor === "accesos" ? "accesos" : "actividad";
}
