import { cn } from "@/lib/utils";
import { formatNumero } from "@/lib/format";

export type DesgloseTono = "ok" | "aviso" | "neutro";

export interface DesgloseFila {
  label: string;
  value: number;
  tono?: DesgloseTono;
  /** Una linea corta debajo. Para lo que el numero solo no explica. */
  hint?: string;
}

const BARRA: Record<DesgloseTono, string> = {
  ok: "bg-[var(--success)]",
  aviso: "bg-[var(--admin-warning)]",
  neutro: "bg-muted-foreground/40",
};

/**
 * Un reparto: unas cuantas filas con su conteo y su parte del total.
 *
 * Existe una sola vez porque el panel lo pide tres veces con la misma forma
 * -conectividad, planes y canales por proveedor- y tres tarjetas casi iguales
 * habrian sido tres sitios donde arreglar el mismo detalle.
 *
 * La barra se mide contra el total que se le pasa, no contra la fila mayor: la
 * pregunta es "que parte del total es esto", y normalizar contra el maximo
 * pintaria siempre una fila llena aunque fuera el 3%.
 */
export function Desglose({
  title,
  hint,
  rows,
  total,
  empty,
}: {
  title: string;
  hint?: string;
  rows: DesgloseFila[];
  total: number;
  /** Que decir cuando no hay ni una fila con datos. */
  empty: string;
}) {
  const conDatos = rows.filter((r) => r.value > 0);

  return (
    <section className="rounded-[var(--radius-lg,22px)] border border-[var(--sa-border-soft,var(--border))] bg-card p-5 shadow-[var(--sa-shadow-card,none)]">
      <h2 className="text-[15px] font-semibold text-[var(--sa-text-title,var(--foreground))]">{title}</h2>
      {hint && <p className="mt-1.5 text-[13px] text-[var(--sa-text-secondary,var(--muted-foreground))]">{hint}</p>}

      {conDatos.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {conDatos.map((fila) => (
            <li key={fila.label}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm">{fila.label}</span>
                <span className="text-sm font-medium tabular-nums">
                  {formatNumero(fila.value)}
                </span>
              </div>
              <div
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
                role="presentation"
              >
                <div
                  className={cn("h-full rounded-full", BARRA[fila.tono ?? "neutro"])}
                  style={{ width: `${total > 0 ? (fila.value / total) * 100 : 0}%` }}
                />
              </div>
              {fila.hint && (
                <p className="mt-1 text-xs text-muted-foreground">{fila.hint}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
