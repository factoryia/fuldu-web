import { duracion } from "@/components/analitica/duracion";
import { POCOS_CASOS, TIPO_DE_PQRS, textoDeVariacion, variacion } from "@/lib/indicadores";
import { cn } from "@/lib/utils";
import type { PqrsMetrics, PqrsModule, ResolutionDistribution } from "@/types";

/** El nombre de un area para mostrar; null = casos que quedaron sin area. */
export function nombreDeArea(clave: string | null, areas: PqrsModule[]): string {
  if (clave == null) return "Sin area";
  return areas.find((a) => a.key === clave)?.label ?? clave;
}

function tiempo(segundos: number | null): string {
  return segundos == null ? "—" : duracion(segundos);
}

/**
 * Los indicadores de la pantalla de PQRS (PQR-01 y PQR-02).
 *
 * Los cuenta el servidor sobre TODOS los casos del negocio: la lista de abajo
 * trae como mucho 200, y un conteo sacado de ella se quedaria corto. No hay un
 * acuerdo de servicio configurado: son tiempos, no incumplimientos.
 */
export function IndicadoresPqrs({
  indicadores,
  areas,
}: {
  /** null = el servidor no respondio: se dice, no se pintan ceros. */
  indicadores: PqrsMetrics | null;
  areas: PqrsModule[];
}) {
  if (!indicadores) {
    return (
      <p className="rounded-xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        No pudimos cargar los indicadores de PQRS en este momento.
      </p>
    );
  }
  const { resolution: r, pending: p } = indicadores;
  const cambio = textoDeVariacion(
    r.resolved.medianSeconds != null && r.resolvedPreviousPeriod.medianSeconds != null
      ? variacion(r.resolved.medianSeconds, r.resolvedPreviousPeriod.medianSeconds)
      : null,
  );

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby="pqrs-pendientes">
        <h2 id="pqrs-pendientes" className="text-sm font-medium">
          Pendientes hoy · {p.total}
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Abiertas o en proceso, de cualquier fecha, por tiempo desde que se registraron.
        </p>
        <ul className="mt-4 grid grid-cols-3 gap-2">
          {[
            { label: "Menos de 2 dias", n: p.under2Days, alerta: false },
            { label: "De 2 a 7 dias", n: p.twoTo7Days, alerta: p.twoTo7Days > 0 },
            { label: "Mas de 7 dias", n: p.over7Days, alerta: p.over7Days > 0 },
          ].map((t) => (
            <li
              key={t.label}
              className={cn("rounded-lg px-3 py-2", t.alerta ? "bg-amber-50 dark:bg-amber-950/30" : "bg-muted/50")}
            >
              <p className="text-xs text-muted-foreground">{t.label}</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums">{t.n}</p>
            </li>
          ))}
        </ul>
        {p.byArea.length > 0 && (
          <table className="mt-4 w-full text-sm">
            <caption className="sr-only">Pendientes por area y antiguedad</caption>
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-1 font-normal">Area</th>
                <th className="py-1 text-right font-normal">&lt;2 d</th>
                <th className="py-1 text-right font-normal">2-7 d</th>
                <th className="py-1 text-right font-normal">&gt;7 d</th>
              </tr>
            </thead>
            <tbody>
              {p.byArea.map((a) => (
                <tr key={a.area ?? "sin-area"} className="border-t border-border">
                  <td className="py-1.5">{nombreDeArea(a.area, areas)}</td>
                  <td className="py-1.5 text-right tabular-nums">{a.under2Days}</td>
                  <td className="py-1.5 text-right tabular-nums">{a.twoTo7Days}</td>
                  <td className={cn("py-1.5 text-right tabular-nums", a.over7Days > 0 && "font-semibold")}>
                    {a.over7Days}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {p.total > 0 && (
          <a href="#casos" className="mt-3 inline-block text-xs text-muted-foreground hover:text-foreground">
            Ver los casos pendientes ↓
          </a>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-labelledby="pqrs-resolucion">
        <h2 id="pqrs-resolucion" className="text-sm font-medium">
          Tiempo de resolucion · ultimos {r.days} dias
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          De registrada a resuelta, para los casos resueltos en el periodo.
        </p>
        {r.resolved.count === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Ningun caso resuelto en el periodo.</p>
        ) : (
          <>
            <dl className="mt-4 grid grid-cols-3 gap-2">
              <Cifra titulo="Mediana" valor={tiempo(r.resolved.medianSeconds)} />
              <Cifra titulo="El 90 % en menos de" valor={tiempo(r.resolved.p90Seconds)} />
              <Cifra titulo="Resueltos" valor={String(r.resolved.count)} />
            </dl>
            <p className="mt-2 text-xs text-subtle">
              {cambio
                ? `Mediana ${cambio} frente a los ${r.days} dias anteriores`
                : "Sin casos resueltos en el periodo anterior para comparar"}
              {r.resolved.count < POCOS_CASOS && " · pocos casos: tomalo con cautela"}
            </p>
            <Grupos titulo="Por tipo" grupos={r.byType} nombre={(k) => (k ? TIPO_DE_PQRS[k] ?? k : "Sin tipo")} />
            <Grupos titulo="Por area" grupos={r.byArea} nombre={(k) => nombreDeArea(k, areas)} />
          </>
        )}
        {r.closed.count > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            Ademas, {r.closed.count} {r.closed.count === 1 ? "caso se cerro" : "casos se cerraron"} sin resolverse
            (duplicados o retirados): no entran en el tiempo de resolucion.
          </p>
        )}
      </section>
    </div>
  );
}

function Cifra({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-lg bg-muted/50 px-3 py-2">
      <dt className="text-xs text-muted-foreground">{titulo}</dt>
      <dd className="mt-0.5 text-lg font-semibold tabular-nums">{valor}</dd>
    </div>
  );
}

function Grupos({
  titulo,
  grupos,
  nombre,
}: {
  titulo: string;
  grupos: { key: string | null; resolution: ResolutionDistribution }[];
  nombre: (clave: string | null) => string;
}) {
  if (grupos.length < 2) return null;
  return (
    <table className="mt-4 w-full text-sm">
      <caption className="mb-1 text-left text-xs text-muted-foreground">{titulo}</caption>
      <tbody>
        {grupos.map((g) => (
          <tr key={g.key ?? "ninguno"} className="border-t border-border">
            <td className="py-1.5">{nombre(g.key)}</td>
            <td className="py-1.5 text-right tabular-nums">
              {tiempo(g.resolution.medianSeconds)}
              <span className="ml-1 text-xs text-muted-foreground">
                · {g.resolution.count} {g.resolution.count === 1 ? "caso" : "casos"}
                {g.resolution.count < POCOS_CASOS && " (pocos)"}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
