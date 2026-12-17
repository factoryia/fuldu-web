import {
  DIAS_DE_LA_SEMANA,
  NOMBRE_DE_CANAL,
  ORIGEN_DE_RESERVA,
  POCOS_CASOS,
  porcentaje,
  textoDePuntos,
} from "@/lib/indicadores";
import { cn } from "@/lib/utils";
import type { InboxProvider, ReservationMetrics, ReservationOutcome } from "@/types";

/** Los canales que se llaman igual se suman: META y YCLOUD son los dos WhatsApp. */
export function porNombreDeCanal(
  porCanal: Partial<Record<InboxProvider, number>>,
): { nombre: string; n: number }[] {
  const suma = new Map<string, number>();
  for (const [canal, n] of Object.entries(porCanal)) {
    if (!n) continue;
    const nombre = NOMBRE_DE_CANAL[canal] ?? canal;
    suma.set(nombre, (suma.get(nombre) ?? 0) + n);
  }
  return [...suma].map(([nombre, n]) => ({ nombre, n })).sort((a, b) => b.n - a.n);
}

/**
 * Los indicadores de la pantalla de Reservas (RES-01 y RES-03).
 *
 * Solo reservas cuya hora ya paso: una futura todavia no termino de ninguna
 * forma. Una confirmada que ya paso es "sin cierre" -nadie marco si llegaron-
 * y no cuenta ni como asistencia ni como inasistencia. No hay plata aqui: las
 * reservas no guardan ingreso, abono ni ocupacion.
 */
export function IndicadoresReservas({
  indicadores,
}: {
  /** null = el servidor no respondio: se dice, no se pintan ceros. */
  indicadores: ReservationMetrics | null;
}) {
  if (!indicadores) {
    return (
      <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        No pudimos cargar los indicadores de reservas en este momento.
      </p>
    );
  }
  const { past: p, pastPreviousPeriod: antes, agent: a, days } = indicadores;
  const conCierre = p.arrived + p.noShow;

  const origenes = indicadores.bySource
    .filter((g) => g.outcome.total > 0)
    .map((g) => ({ nombre: ORIGEN_DE_RESERVA[g.key] ?? g.key, cifras: g.outcome }));
  const dias = DIAS_DE_LA_SEMANA.flatMap((d) => {
    const g = indicadores.byWeekday.find((w) => w.key === d.key);
    return g && g.outcome.total > 0 ? [{ nombre: d.label, cifras: g.outcome }] : [];
  });

  const comparacion =
    antes.total > 0
      ? [
          ["cancelaciones", textoDePuntos(p.cancellationRate, antes.cancellationRate)],
          ["inasistencia", textoDePuntos(p.noShowRate, antes.noShowRate)],
        ]
          .filter(([, t]) => t != null)
          .map(([que, t]) => `${que} ${t}`)
      : [];

  const canales = porNombreDeCanal(a.byChannel);
  const cambioAgente = a.registeredPrevious > 0 ? textoDePuntos(a.agentShare, a.agentSharePrevious) : null;

  return (
    <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby="reservas-cierre">
        <h2 id="reservas-cierre" className="text-sm font-medium">
          Como terminaron · ultimos {days} dias
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Reservas cuya hora ya paso. &quot;No vinieron&quot; se cuenta sobre las que alguien cerro: llegaron o no
          vinieron.
        </p>
        {p.total === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Ninguna reserva paso en el periodo.</p>
        ) : (
          <>
            <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Cifra titulo="Pasadas" valor={String(p.total)} />
              <Cifra
                titulo="Canceladas"
                valor={porcentaje(p.cancellationRate)}
                detalle={`${p.cancelled} de ${p.total}`}
              />
              <Cifra
                titulo="No vinieron"
                valor={porcentaje(p.noShowRate)}
                detalle={conCierre > 0 ? `${p.noShow} de ${conCierre} con cierre` : "ninguna con cierre"}
              />
              <Cifra
                titulo="Sin cierre"
                valor={porcentaje(p.unclosedRate)}
                detalle={`${p.unclosed} confirmadas sin marcar`}
                alerta={p.unclosed > 0}
              />
            </dl>
            <p className="mt-2 text-xs text-subtle">
              {comparacion.length > 0
                ? `Frente a los ${days} dias anteriores: ${comparacion.join(" · ")}`
                : "Sin reservas pasadas en el periodo anterior para comparar"}
              {(p.total < POCOS_CASOS || (conCierre > 0 && conCierre < POCOS_CASOS)) &&
                " · pocos casos: tomalo con cautela"}
            </p>
            {p.unclosed > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                Mientras haya reservas sin cierre, la inasistencia real puede ser mayor o menor: pasalas a Llegaron o
                No vinieron en el tablero.
              </p>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Tabla titulo="Por origen" filas={origenes} />
              <Tabla titulo="Por dia de la semana" filas={dias} />
            </div>
          </>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby="reservas-agente">
        <h2 id="reservas-agente" className="text-sm font-medium">
          Registradas por el agente · ultimos {days} dias
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Por fecha de registro, no de la reserva. &quot;Del agente&quot; = la tomo el agente en un chat.
        </p>
        {a.registered === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No se registro ninguna reserva en el periodo.</p>
        ) : (
          <>
            <dl className="mt-4 grid grid-cols-2 gap-2">
              <Cifra titulo="Del agente" valor={String(a.byAgent)} detalle={`de ${a.registered} registradas`} />
              <Cifra titulo="Participacion" valor={porcentaje(a.agentShare)} />
            </dl>
            <p className="mt-2 text-xs text-subtle">
              {cambioAgente
                ? `Antes ${porcentaje(a.agentSharePrevious)} (${a.byAgentPrevious} de ${a.registeredPrevious}): ${cambioAgente}`
                : "Sin reservas registradas en el periodo anterior para comparar"}
            </p>
            {(canales.length > 0 || a.withoutChannel > 0) && (
              <ul className="mt-4 space-y-1 text-sm">
                {canales.map((c) => (
                  <li key={c.nombre} className="flex justify-between border-t border-border pt-1">
                    <span>{c.nombre}</span>
                    <span className="tabular-nums">{c.n}</span>
                  </li>
                ))}
                {a.withoutChannel > 0 && (
                  <li className="flex justify-between border-t border-border pt-1 text-muted-foreground">
                    <span>Sin canal identificado</span>
                    <span className="tabular-nums">{a.withoutChannel}</span>
                  </li>
                )}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function Cifra({
  titulo,
  valor,
  detalle,
  alerta = false,
}: {
  titulo: string;
  valor: string;
  detalle?: string;
  alerta?: boolean;
}) {
  return (
    <div className={cn("rounded-lg px-3 py-2", alerta ? "bg-amber-50 dark:bg-amber-950/30" : "bg-muted/50")}>
      <dt className="text-xs text-muted-foreground">{titulo}</dt>
      <dd className="mt-0.5 text-lg font-semibold tabular-nums">{valor}</dd>
      {detalle && <dd className="text-xs text-muted-foreground">{detalle}</dd>}
    </div>
  );
}

function Tabla({ titulo, filas }: { titulo: string; filas: { nombre: string; cifras: ReservationOutcome }[] }) {
  if (filas.length === 0) return null;
  return (
    <table className="w-full text-sm">
      <caption className="mb-1 text-left text-xs text-muted-foreground">{titulo}</caption>
      <thead>
        <tr className="text-left text-xs text-muted-foreground">
          <th className="py-1 font-normal">
            <span className="sr-only">Grupo</span>
          </th>
          <th className="py-1 text-right font-normal">Pasadas</th>
          <th className="py-1 text-right font-normal">Cancel.</th>
          <th className="py-1 text-right font-normal">No vino</th>
          <th className="py-1 text-right font-normal">Sin cierre</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((f) => (
          <tr key={f.nombre} className="border-t border-border">
            <td className="py-1.5">
              {f.nombre}
              {f.cifras.total < POCOS_CASOS && <span className="ml-1 text-xs text-muted-foreground">(pocos)</span>}
            </td>
            <td className="py-1.5 text-right tabular-nums">{f.cifras.total}</td>
            <td className="py-1.5 text-right tabular-nums">{porcentaje(f.cifras.cancellationRate)}</td>
            <td className="py-1.5 text-right tabular-nums">{porcentaje(f.cifras.noShowRate)}</td>
            <td className="py-1.5 text-right tabular-nums">{porcentaje(f.cifras.unclosedRate)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
