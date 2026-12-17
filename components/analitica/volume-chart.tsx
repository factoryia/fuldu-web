import type { DayPoint } from "@/types";

import { fechaDeDia } from "@/lib/format";
import { cn } from "@/lib/utils";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const SEMANA = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"];

type Barra = {
  clave: string;
  total: number;
  /** Etiqueta del eje. Vacia si no cabe pintar todas. */
  label: string;
  rango: string;
};

/**
 * El backend manda un punto por cada dia del periodo, en orden y en dias de
 * Colombia, tambien los dias en cero: aqui no se recalcula ninguna fecha. Antes
 * se armaban las claves con el "hoy" UTC del navegador y, desde las 7 de la
 * noche, el dia de hoy no aparecia.
 */
function serieDiaria(points: DayPoint[]) {
  return points.map((p) => ({ clave: p.day, fecha: fechaDeDia(p.day), total: p.conversations }));
}

function etiquetaDia(fecha: Date, days: number) {
  if (days <= 7) return SEMANA[fecha.getUTCDay()];
  return `${fecha.getUTCDate()} ${MESES[fecha.getUTCMonth()]}`;
}

function barrasDe(points: DayPoint[], days: number): Barra[] {
  const diaria = serieDiaria(points);

  if (days <= 31) {
    const paso = days <= 7 ? 1 : days <= 14 ? 2 : 5;
    return diaria.map((d, i) => ({
      clave: d.clave,
      total: d.total,
      label: i % paso === 0 || i === diaria.length - 1 ? etiquetaDia(d.fecha, days) : "",
      rango: d.fecha.toLocaleDateString("es-CO", {
        timeZone: "UTC",
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    }));
  }

  const semanas: Barra[] = [];
  for (let i = 0; i < diaria.length; i += 7) {
    const trozo = diaria.slice(i, i + 7);
    const total = trozo.reduce((s, d) => s + d.total, 0);
    const desde = trozo[0].fecha;
    const hasta = trozo[trozo.length - 1].fecha;
    semanas.push({
      clave: trozo[0].clave,
      total,
      label: `${desde.getUTCDate()} ${MESES[desde.getUTCMonth()]}`,
      rango: `${desde.getUTCDate()}–${hasta.getUTCDate()} ${MESES[hasta.getUTCMonth()]}`,
    });
  }
  return semanas;
}

function mediaAlDia(total: number, days: number) {
  if (total === 0) return null;
  const media = total / days;
  return media < 1 ? `${media.toFixed(1)} al dia` : `${Math.round(media)} al dia`;
}

/**
 * Volumen de conversaciones.
 *
 * Barras en CSS: hidratar una libreria de graficas por treinta rectangulos
 * no vale la pena. En 90 dias se agrupa por semana; si no, cada barra es un
 * dia y el eje solo etiqueta las que caben. Los dias en cero se marcan con
 * un trazo, no desaparecen: si no, el grafico parece roto.
 */
export function VolumeChart({ points, days }: { points: DayPoint[]; days: number }) {
  const barras = barrasDe(points, days);
  const maximo = Math.max(1, ...barras.map((b) => b.total));
  const total = barras.reduce((s, b) => s + b.total, 0);
  const media = mediaAlDia(total, days);
  const pico = barras.reduce((m, b) => (b.total > m.total ? b : m), barras[0]);
  const agrupaSemana = days > 31;
  const ultima = barras.length - 1;

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">
          {agrupaSemana ? "Conversaciones por semana" : "Conversaciones por dia"}
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {total} en {days} dias
          {media && ` · ${media}`}
        </span>
      </div>

      {total === 0 ? (
        <p className="mt-10 mb-2 text-center text-sm text-muted-foreground">
          Todavia no hay conversaciones en este periodo.
        </p>
      ) : (
        <>
          <div
            className="mt-2 flex h-52 items-end gap-px overflow-visible pt-8 sm:gap-0.5"
            role="img"
            aria-label={`Conversaciones por ${agrupaSemana ? "semana" : "dia"} en los ultimos ${days} dias`}
          >
            {barras.map((b, i) => {
              const alto = b.total === 0 ? 3 : Math.max(8, (b.total / maximo) * 100);
              return (
                <div key={b.clave} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
                  <div
                    className={cn(
                      "w-full rounded-t transition-colors",
                      b.total === 0
                        ? "bg-muted-foreground/20"
                        : "bg-primary/80 group-hover:bg-primary",
                    )}
                    style={{ height: `${alto}%` }}
                  />
                  <span
                    className={cn(
                      "pointer-events-none absolute top-0 z-10 hidden whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-[11px] shadow-sm group-hover:block",
                      i === 0 && "left-0",
                      i === ultima && "right-0",
                      i !== 0 && i !== ultima && "left-1/2 -translate-x-1/2",
                    )}
                  >
                    {b.rango}: {b.total}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-px sm:gap-0.5" aria-hidden>
            {barras.map((b) => (
              <span
                key={b.clave}
                className="min-w-0 flex-1 truncate text-center text-[10px] text-subtle"
              >
                {b.label}
              </span>
            ))}
          </div>
          {pico && pico.total > 0 && (
            <p className="mt-4 text-xs text-muted-foreground">
              Pico: {pico.rango} · {pico.total}{" "}
              {pico.total === 1 ? "conversacion" : "conversaciones"}.
            </p>
          )}
        </>
      )}
    </section>
  );
}
