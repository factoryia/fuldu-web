import { cn } from "@/lib/utils";

/**
 * Contador pequeno de la navegacion.
 *
 * Dos niveles con significado distinto: el suave es informativo (cuantos hay) y
 * el solido reclama atencion (algo espera respuesta). Usar el mismo para todo
 * convertiria los contadores en ruido que nadie mira.
 *
 * La jerarquia la marca el peso, no el matiz. Antes el nivel de atencion era
 * amarillo, el unico color de la interfaz que no se relacionaba con nada; un
 * morado solido destaca igual sin salirse de la paleta.
 */
export function NavBadge({
  children,
  tone = "brand",
}: {
  children: React.ReactNode;
  tone?: "brand" | "warn";
}) {
  return (
    <span
      className={cn(
        "inline-flex min-w-[22px] items-center justify-center rounded-md px-1.5 py-0.5 text-[12px] font-medium tabular-nums",
        tone === "warn"
          ? "bg-primary-solid text-primary-foreground"
          : "bg-badge-brand text-badge-brand-foreground",
      )}
    >
      {children}
    </span>
  );
}
