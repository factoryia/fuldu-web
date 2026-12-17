"use client";

import { formatDuration, intervalToDuration } from "date-fns";
import { es } from "date-fns/locale";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { textoDeCreditos } from "@/lib/sitios";
import type { SiteUsage } from "@/types";

interface Props {
  usage: SiteUsage;
}

/**
 * Los creditos del mes encima del cuadro del chat (usage de Nextly, sin el
 * boton Upgrade: los creditos vienen con el plan del negocio). Una linea y
 * una barra fina.
 */
export const Usage = ({ usage }: Props) => {
  const limite = Math.max(usage.limit, 1);
  const porcentaje = Math.min(100, Math.max(0, (usage.remaining / limite) * 100));
  const agotados = usage.remaining <= 0;

  // Depende de "ahora": se calcula en el cliente para que el servidor y la
  // hidratacion no pinten minutos distintos (como TimeAgo).
  const [resetTime, setResetTime] = useState<string | null>(null);
  useEffect(() => {
    const update = () => {
      const msBeforeNext = Math.max(0, Date.parse(usage.resetsAt) - Date.now()) || 0;
      setResetTime(
        formatDuration(intervalToDuration({ start: 0, end: msBeforeNext }), {
          format: ["months", "days", "hours"],
          locale: es,
        }) || "menos de una hora"
      );
    };
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [usage.resetsAt]);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs">
        <p className={cn("font-medium", agotados && "text-destructive")}>{textoDeCreditos(usage)}</p>
        {resetTime && <p className="text-muted-foreground">Se renuevan en {resetTime}</p>}
      </div>
      <div
        className="h-1 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Créditos que quedan"
        aria-valuemin={0}
        aria-valuemax={usage.limit}
        aria-valuenow={Math.max(0, usage.remaining)}
      >
        <div
          className={cn("h-full rounded-full transition-all", agotados ? "bg-destructive" : "bg-foreground/70")}
          style={{ width: `${porcentaje}%` }}
        />
      </div>
    </div>
  );
};
