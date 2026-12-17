export const PERIODOS = [7, 30, 90] as const;

export type Periodo = (typeof PERIODOS)[number];

export function periodoDe(dias: string | undefined): Periodo {
  return PERIODOS.find((p) => String(p) === dias) ?? 30;
}

/**
 * La URL de una pantalla de analitica con su periodo y sus filtros. Los vacios
 * no se escriben, y la pagina de un listado no se conserva: con otro periodo u
 * otro filtro, la pagina 4 ya no es la misma.
 */
export function urlDeAnalitica(
  base: string,
  dias: Periodo,
  filtros: Record<string, string | null | undefined> = {},
) {
  const q = new URLSearchParams({ dias: String(dias) });
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor) q.set(clave, valor);
  }
  return `${base}?${q}`;
}

/**
 * Selector 7 / 30 / 90.
 *
 * Enlaces, no botones: el periodo vive en la URL y la pagina es un Server
 * Component. Tres opciones caben en un control; mas de tres nadie las usa.
 * Cambiar el periodo conserva los filtros que la pantalla le pase.
 */
export function PeriodNav({
  actual,
  base = "/analitica",
  filtros,
}: {
  actual: Periodo;
  base?: string;
  filtros?: Record<string, string | null | undefined>;
}) {
  return (
    <nav
      className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5"
      aria-label="Periodo"
    >
      {PERIODOS.map((p) => (
        <a
          key={p}
          href={urlDeAnalitica(base, p, filtros)}
          aria-current={p === actual ? "page" : undefined}
          className={
            p === actual
              ? "rounded-md bg-background px-2.5 py-1 text-xs font-medium shadow-sm"
              : "rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          }
        >
          {p} dias
        </a>
      ))}
    </nav>
  );
}
