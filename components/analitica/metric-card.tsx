import type { LucideIcon } from "lucide-react";

interface Props {
  label: string;
  value: string;
  /**
   * La linea de abajo. Acepta nodos y no solo texto porque el panel de
   * plataforma pone ahi la variacion contra el mes anterior, que necesita
   * flecha y color para leerse de un vistazo.
   */
  hint?: React.ReactNode;
  icon: LucideIcon;
}

/**
 * Un numero grande con su etiqueta.
 *
 * El valor se pinta en tabular-nums para que al cambiar de periodo las cifras
 * no bailen de ancho.
 */
export function MetricCard({ label, value, hint, icon: Icon }: Props) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4 shrink-0" strokeWidth={1.7} aria-hidden />
        <span className="text-xs font-medium uppercase tracking-[0.04em]">{label}</span>
      </div>
      <p className="mt-3 text-2xl font-semibold leading-none tracking-tight tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-2 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
