"use client";

import { calendario } from "@/lib/calendario-de-frecuencia";
import type { InsumoDelMaestro } from "@/types";

const diaCorto = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short" });

/**
 * Que insumos por frecuencia entran en cada domingo de pedido de las proximas
 * semanas (Camilo, 11 nov 2026: "como muestro que cae en esas fechas"). Es la
 * misma regla del pedido, sin depender del POS: se ve aunque el POS sea una
 * copia vieja, y cambia al guardar la frecuencia o la fecha de un insumo.
 */
export function CalendarioDeFrecuencia({
  insumos,
  onElegir,
}: {
  insumos: InsumoDelMaestro[];
  /** Si viene, cada semana tiene un boton para abrir ese pedido. */
  onElegir?: (domingo: string) => void;
}) {
  const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
  const semanas = calendario(insumos, hoy, 8);
  const sinFecha = insumos.filter(
    (i) => i.modalidad === "FRECUENCIA" && i.habilitado && (!i.frecuenciaDias || !i.fechaBase),
  );
  if (!insumos.some((i) => i.modalidad === "FRECUENCIA")) return null;
  return (
    <section className="space-y-3" aria-labelledby="calendario-frecuencia">
      <div>
        <h2 id="calendario-frecuencia" className="text-sm font-medium">
          Calendario de frecuencia
        </h2>
        <p className="text-sm text-muted-foreground">
          Qué insumos por frecuencia entran en el pedido de cada domingo (la entrega es la semana que sigue). Se cuenta
          desde la fecha «desde» de cada insumo; si cambias la frecuencia o la fecha y guardas, el calendario cambia.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {semanas.map((s) => (
          <div key={s.pedido} className="rounded-xl border border-border bg-card p-3">
            <p className="text-xs text-muted-foreground">
              Pedido del <span className="font-medium text-foreground">{diaCorto(s.pedido)}</span> · entrega desde el{" "}
              {diaCorto(s.entrega)}
            </p>
            {onElegir && s.insumos.length > 0 && (
              <button
                type="button"
                className="mt-1 text-xs font-medium underline underline-offset-2"
                onClick={() => onElegir(s.pedido)}
              >
                Ver ese pedido
              </button>
            )}
            {s.insumos.length === 0 ? (
              <p className="mt-1.5 text-sm text-muted-foreground">Ninguno</p>
            ) : (
              <ul className="mt-1.5 space-y-0.5 text-sm">
                {s.insumos.map((x) => (
                  <li key={x.nombre}>
                    <span className="font-medium">{x.nombre}</span>
                    <span className="text-muted-foreground">
                      {" "}
                      · {x.cantidad}
                      {x.unidad ? ` ${x.unidad.split(",")[0]}` : ""}
                      {x.entregas > 1 ? ` (${x.entregas} entregas)` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
      {sinFecha.length > 0 && (
        <p className="text-xs text-[var(--warning,#b45309)]">
          Sin frecuencia o sin fecha, no entran nunca solos: {sinFecha.map((i) => i.nombre).join(", ")}.
        </p>
      )}
    </section>
  );
}
