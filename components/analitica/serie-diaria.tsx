import { fechaDeDia, formatNumero } from "@/lib/format";
import { cn } from "@/lib/utils";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const SEMANA = ["dom", "lun", "mar", "mie", "jue", "vie", "sab"];

export type PuntoDeSerie = { day: string; value: number | null };

type Barra = {
  clave: string;
  /** null = sin dato: antes de que se guardara, no cero. */
  valor: number | null;
  /** Una semana con dias sin dato: su valor no es de la semana entera. */
  parcial: boolean;
  label: string;
  rango: string;
};

function etiqueta(fecha: Date, dias: number) {
  if (dias <= 7) return SEMANA[fecha.getUTCDay()];
  return `${fecha.getUTCDate()} ${MESES[fecha.getUTCMonth()]}`;
}

/**
 * Las barras de la serie. En mas de un mes se agrupa por semana: sumando si es
 * un conteo, o con el ultimo dia si es un nivel (el stock al final de la semana).
 * Los dias sin dato no suman como cero: una semana sin ningun dato queda sin
 * dato, y una con algunos se marca como parcial.
 */
export function barrasDeSerie(puntos: PuntoDeSerie[], agregar: "suma" | "ultimo"): Barra[] {
  const dias = puntos.length;
  if (dias <= 31) {
    const paso = dias <= 7 ? 1 : dias <= 14 ? 2 : 5;
    return puntos.map((p, i) => {
      const fecha = fechaDeDia(p.day);
      return {
        clave: p.day,
        valor: p.value,
        parcial: false,
        label: i % paso === 0 || i === dias - 1 ? etiqueta(fecha, dias) : "",
        rango: fecha.toLocaleDateString("es-CO", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }),
      };
    });
  }
  const barras: Barra[] = [];
  for (let i = 0; i < puntos.length; i += 7) {
    const trozo = puntos.slice(i, i + 7);
    const conDato = trozo.filter((p) => p.value != null);
    const desde = fechaDeDia(trozo[0].day);
    const hasta = fechaDeDia(trozo[trozo.length - 1].day);
    let valor: number | null = null;
    if (conDato.length > 0) {
      valor = agregar === "suma"
        ? conDato.reduce((s, p) => s + (p.value ?? 0), 0)
        : (conDato[conDato.length - 1].value ?? null);
    }
    barras.push({
      clave: trozo[0].day,
      valor,
      parcial: conDato.length > 0 && conDato.length < trozo.length,
      label: `${desde.getUTCDate()} ${MESES[desde.getUTCMonth()]}`,
      rango: `${desde.getUTCDate()}–${hasta.getUTCDate()} ${MESES[hasta.getUTCMonth()]}`,
    });
  }
  return barras;
}

/**
 * Una serie por dia en barras de CSS, como VolumeChart, pero que distingue
 * "sin dato" de cero: los dias de antes de que se guardaran los datos se
 * pintan con un trazo punteado y lo dicen al pasar el cursor.
 */
export function SerieDiaria({
  titulo,
  descripcion,
  puntos,
  agregar = "suma",
  formato = formatNumero,
  vacio,
}: {
  titulo: string;
  descripcion?: string;
  puntos: PuntoDeSerie[];
  agregar?: "suma" | "ultimo";
  formato?: (n: number) => string;
  /** Lo que se dice si no hay ningun valor mayor que cero. */
  vacio: string;
}) {
  const barras = barrasDeSerie(puntos, agregar);
  const valores = barras.map((b) => b.valor ?? 0);
  const maximo = Math.max(1, ...valores);
  const hayAlgo = barras.some((b) => (b.valor ?? 0) > 0);
  const sinDato = barras.filter((b) => b.valor == null).length;
  const ultima = barras.length - 1;

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">
          {titulo}
          {puntos.length > 31 && <span className="font-normal text-muted-foreground"> · por semana</span>}
        </h2>
        {sinDato > 0 && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-dashed border-muted-foreground/60" aria-hidden />
            sin dato
          </span>
        )}
      </div>
      {descripcion && <p className="mt-0.5 text-xs text-muted-foreground">{descripcion}</p>}

      {!hayAlgo ? (
        <p className="mt-10 mb-2 text-center text-sm text-muted-foreground">
          {sinDato === barras.length ? "Sin datos para este periodo: todavia no se guardaban." : vacio}
        </p>
      ) : (
        <>
          <div className="mt-2 flex h-44 items-end gap-px pt-8 sm:gap-0.5" role="img" aria-label={titulo}>
            {barras.map((b, i) => {
              const alto = b.valor == null ? 100 : b.valor === 0 ? 3 : Math.max(8, (b.valor / maximo) * 100);
              return (
                <div key={b.clave} className="group relative flex h-full min-w-0 flex-1 flex-col justify-end">
                  <div
                    className={cn(
                      "w-full rounded-t transition-colors",
                      b.valor == null
                        ? "border border-dashed border-muted-foreground/30 bg-transparent"
                        : b.valor === 0
                          ? "bg-muted-foreground/20"
                          : b.parcial
                            ? "bg-primary/45 group-hover:bg-primary/60"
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
                    {b.rango}: {b.valor == null ? "sin dato" : formato(b.valor)}
                    {b.parcial && " (semana con dias sin dato)"}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-px sm:gap-0.5" aria-hidden>
            {barras.map((b) => (
              <span key={b.clave} className="min-w-0 flex-1 truncate text-center text-[10px] text-subtle">
                {b.label}
              </span>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
