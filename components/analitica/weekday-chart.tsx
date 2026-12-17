import type { DayPoint } from "@/types";

const DIAS = [
  { i: 1, label: "Lun" },
  { i: 2, label: "Mar" },
  { i: 3, label: "Mie" },
  { i: 4, label: "Jue" },
  { i: 5, label: "Vie" },
  { i: 6, label: "Sab" },
  { i: 0, label: "Dom" },
] as const;

/**
 * En que dias de la semana entra trabajo.
 *
 * Sale de la misma serie diaria: no es otra consulta. Un restaurante que
 * atiende el finde lo ve aqui; un comercio de lunes a viernes, tambien.
 */
export function WeekdayChart({ points }: { points: DayPoint[] }) {
  const porDia = DIAS.map((d) => ({
    ...d,
    total: points
      .filter((p) => new Date(`${p.day}T00:00:00Z`).getUTCDay() === d.i)
      .reduce((s, p) => s + p.conversations, 0),
  }));
  const maximo = Math.max(1, ...porDia.map((d) => d.total));
  const total = porDia.reduce((s, d) => s + d.total, 0);

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 className="text-sm font-medium">Por dia de la semana</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Cuando llegan conversaciones nuevas, no cuando se contestan.
      </p>

      {total === 0 ? (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Sin volumen todavia para ver un patron.
        </p>
      ) : (
        <ul className="mt-5 space-y-2.5">
          {porDia.map((d) => (
            <li key={d.label} className="flex items-center gap-3">
              <span className="w-8 shrink-0 text-xs text-muted-foreground">{d.label}</span>
              <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary/80"
                  style={{ width: `${(d.total / maximo) * 100}%` }}
                />
              </div>
              <span className="w-6 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                {d.total}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
