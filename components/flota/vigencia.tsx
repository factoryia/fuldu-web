import { AlertTriangle, CheckCircle2, CircleDashed, Clock, MinusCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cuando, fechaCorta, type Vigencia } from "@/lib/flota";
import { cn } from "@/lib/utils";

const NIVEL = {
  AL_DIA: { variante: "success", icono: CheckCircle2, caja: "border-[var(--success)]/30 bg-[var(--success)]/5", tinta: "text-[var(--success)]" },
  POR_VENCER: { variante: "warning", icono: Clock, caja: "border-[var(--warning)]/30 bg-[var(--warning)]/5", tinta: "text-[var(--warning)]" },
  VENCIDO: { variante: "danger", icono: AlertTriangle, caja: "border-destructive/30 bg-destructive/5", tinta: "text-destructive" },
  FALTA: { variante: "danger", icono: AlertTriangle, caja: "border-destructive/30 bg-destructive/5", tinta: "text-destructive" },
  SIN_CARGAR: { variante: "neutral", icono: CircleDashed, caja: "border-dashed border-border", tinta: "text-muted-foreground" },
  SIN_FECHA: { variante: "neutral", icono: CheckCircle2, caja: "border-border", tinta: "text-muted-foreground" },
  NO_APLICA: { variante: "neutral", icono: MinusCircle, caja: "border-border opacity-70", tinta: "text-muted-foreground" },
} as const;

function titular({ nivel, documento }: Vigencia): string {
  if (nivel === "NO_APLICA") return "No aplica";
  if (nivel === "FALTA") return "Falta";
  if (nivel === "SIN_CARGAR") return "Sin cargar";
  return documento?.vence ? fechaCorta(documento.vence) : "Cargado";
}

/** En una celda de la lista: la fecha, del color de como esta. */
export function VigenciaBadge({ vigencia }: { vigencia: Vigencia }) {
  return (
    <Badge variant={NIVEL[vigencia.nivel].variante} className="whitespace-nowrap" title={vigencia.dias == null ? undefined : cuando(vigencia)}>
      {titular(vigencia)}
    </Badge>
  );
}

/** Una luz del semaforo documental de la ficha. */
export function VigenciaTarjeta({ label, vigencia }: { label: string; vigencia: Vigencia }) {
  const { icono: Icono, caja, tinta } = NIVEL[vigencia.nivel];
  return (
    <li className={cn("flex flex-col justify-between gap-3 rounded-xl border p-4", caja)}>
      <p className="flex items-start justify-between gap-2 text-xs font-medium text-muted-foreground">
        {label}
        <Icono className={cn("size-4 shrink-0", tinta)} aria-hidden />
      </p>
      <div>
        <p className="font-semibold tabular-nums">{titular(vigencia)}</p>
        <p className={cn("text-xs", tinta)}>
          {vigencia.dias != null ? cuando(vigencia) : vigencia.nivel === "SIN_FECHA" ? "Sin fecha de vencimiento" : "\u00a0"}
        </p>
      </div>
    </li>
  );
}
