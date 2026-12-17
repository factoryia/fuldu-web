import { cn } from "@/lib/utils";

export type PrioridadHilo = "ALTA" | "MEDIA" | "BAJA";

const ETIQUETA: Record<PrioridadHilo, string> = {
  ALTA: "Alta",
  MEDIA: "Media",
  BAJA: "Baja",
};

/**
 * Marca de urgencia del hilo. Tres valores fijos, no una etiqueta del negocio.
 */
export function PriorityChip({
  prioridad,
  className,
}: {
  prioridad: PrioridadHilo | null | undefined;
  className?: string;
}) {
  if (!prioridad) return null;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium",
        prioridad === "ALTA" && "bg-destructive/12 text-destructive",
        prioridad === "MEDIA" && "bg-[var(--warning)]/12 text-[var(--warning)]",
        prioridad === "BAJA" && "bg-secondary text-muted-foreground",
        className,
      )}
    >
      {ETIQUETA[prioridad]}
    </span>
  );
}

export const NIVELES_PRIORIDAD: { valor: PrioridadHilo; label: string }[] = [
  { valor: "ALTA", label: "Alta" },
  { valor: "MEDIA", label: "Media" },
  { valor: "BAJA", label: "Baja" },
];
