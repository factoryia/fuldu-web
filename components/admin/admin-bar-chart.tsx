import type { DayPoint } from "@/types";

import { fechaDeDia } from "@/lib/format";
import { cn } from "@/lib/utils";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/**
 * Las barras, tal como vienen: el backend manda un punto por cada dia del
 * periodo, en orden y en dias de Colombia, tambien los dias en cero. Antes se
 * armaban las claves con el "hoy" UTC del navegador y, desde las 7 de la noche,
 * el ultimo dia no coincidia con el de la serie.
 */
function serieDiaria(points: DayPoint[]) {
  return points.map((p) => ({ clave: p.day, fecha: fechaDeDia(p.day), total: p.conversations }));
}

function etiquetaDia(fecha: Date, days: number) {
  if (days <= 7) {
    return new Intl.DateTimeFormat("es", { weekday: "narrow", timeZone: "UTC" }).format(fecha);
  }
  return `${fecha.getUTCDate()} ${MESES[fecha.getUTCMonth()]}`;
}

/**
 * Barras simples para el panel admin..
 *
 * El truco es el mismo que en VolumeChart: la columna lleva h-full dentro de
 * un contenedor con altura fija. Un height en % sobre un padre sin altura
 * definida colapsa a cero y deja un cuadro blanco.
 */
export function AdminBarChart({
  points,
  days = 7,
  emptyMessage = "Sin actividad en este periodo.",
}: {
  points: DayPoint[];
  days?: number;
  emptyMessage?: string;
}) {
  const barras = serieDiaria(points);
  const maximo = Math.max(1, ...barras.map((b) => b.total));
  const total = barras.reduce((s, b) => s + b.total, 0);

  if (total === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-border bg-background px-4">
        <p className="text-center text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-background px-4 pb-4 pt-4">
      <div
        className="flex h-28 items-end gap-1 sm:gap-2"
        role="img"
        aria-label={`Actividad de los ultimos ${days} dias`}
      >
        {barras.map((b) => {
          const alto = b.total === 0 ? 3 : Math.max(8, (b.total / maximo) * 100);
          return (
            <div key={b.clave} className="flex h-full min-w-0 flex-1 flex-col justify-end">
              <div
                className={cn(
                  "mx-auto w-full max-w-8 rounded-md",
                  b.total === 0 ? "bg-muted-foreground/20" : "bg-foreground/20",
                )}
                style={{ height: `${alto}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1 sm:gap-2" aria-hidden>
        {barras.map((b) => (
          <span
            key={b.clave}
            className="min-w-0 flex-1 text-center text-[10px] text-subtle"
          >
            {etiquetaDia(b.fecha, days)}
          </span>
        ))}
      </div>
    </div>
  );
}
