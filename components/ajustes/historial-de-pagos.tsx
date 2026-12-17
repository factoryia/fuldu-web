import {
  ESTADO_DE_COBRO,
  dinero,
  fechaLarga,
  type Tono,
} from "@/lib/cobro-del-plan";
import { cn } from "@/lib/utils";
import type { PlanCharge } from "@/types";

const TONO: Record<Tono, string> = {
  ok: "border-[var(--success)]/30 text-[var(--success)]",
  aviso: "border-[var(--warning)]/30 text-[var(--warning)]",
  error: "border-destructive/30 text-destructive",
  neutro: "border-border text-muted-foreground",
};

/**
 * Los cobros de la mensualidad del negocio, con su estado. Si uno fallo, el
 * motivo va debajo y a la vista: es lo que el dueno viene a buscar.
 */
export function HistorialDePagos({ cobros }: { cobros: PlanCharge[] }) {
  if (cobros.length === 0) return null;

  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="px-5 pt-5">
        <h2 className="text-base font-semibold">Historial de pagos</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Cada cobro de tu plan en Mezzi y como termino.
        </p>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-border text-left text-xs text-muted-foreground">
              <th className="px-5 py-2 font-medium">Fecha</th>
              <th className="px-3 py-2 font-medium">Plan</th>
              <th className="px-3 py-2 font-medium">Periodo</th>
              <th className="px-3 py-2 text-right font-medium">Valor</th>
              <th className="px-5 py-2 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody>
            {cobros.map((c) => {
              const estado =
                ESTADO_DE_COBRO[c.status] ?? ESTADO_DE_COBRO.PENDING;
              return (
                <tr
                  key={c.reference}
                  className="border-b border-border last:border-0 align-top"
                >
                  <td className="whitespace-nowrap px-5 py-2.5">
                    {fechaLarga(c.createdAt)}
                  </td>
                  <td className="px-3 py-2.5">{c.planTitle ?? "—"}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">
                    {c.periodStart && c.periodEnd
                      ? `${fechaLarga(c.periodStart)} – ${fechaLarga(c.periodEnd)}`
                      : "—"}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
                    {dinero(c.amountCents, c.currency)}
                  </td>
                  <td className="px-5 py-2.5">
                    <span
                      className={cn(
                        "inline-flex rounded-full border px-2 py-0.5 text-xs font-medium",
                        TONO[estado.tono],
                      )}
                    >
                      {estado.etiqueta}
                    </span>
                    {c.errorMessage && c.status !== "APPROVED" && (
                      <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                        {c.errorMessage}
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
