import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { formatMoneda, formatNumero } from "@/lib/format";
import { CONTRA_QUE, PEDIDOS_PENDIENTES, textoDeVariacion, variacion } from "@/lib/indicadores";
import { cn } from "@/lib/utils";
import type { SalesOverview, SalesPeriod } from "@/types";

const TITULO: Record<SalesPeriod["kind"], string> = {
  HOY: "Hoy",
  ULTIMOS_7_DIAS: "Ultimos 7 dias",
  MES: "Este mes",
};

/**
 * Las ventas de la Tienda: hoy, los ultimos 7 dias y el mes, cada uno contra
 * su tramo anterior a la misma hora, y los pendientes por antiguedad.
 *
 * Lo usan el inicio de la Tienda y Finanzas, con los mismos numeros del
 * servidor (GET /sales/overview). Son ingresos brutos: nunca dice "ganancia".
 */
export function VentasResumen({ ventas }: { ventas: SalesOverview | null }) {
  if (!ventas) {
    return (
      <p className="rounded-xl border border-border bg-background px-4 py-4 text-sm text-muted-foreground">
        No pudimos cargar las ventas en este momento.
      </p>
    );
  }
  const plata = (cents: number) => formatMoneda(cents, ventas.currency);
  const mes = ventas.month.current;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {[ventas.today, ventas.last7Days, ventas.month].map((p) => (
          <TarjetaDeTramo key={p.kind} tramo={p} plata={plata} />
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        Pedidos pagados o entregados, por la fecha del pago. Son ingresos: no descuentan costos.
      </p>

      {mes.paidCount > 0 && (
        <dl className="grid gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Este mes, confirmado por la pasarela</dt>
            <dd className="mt-0.5 font-medium tabular-nums">
              {plata(mes.verifiedCents)} · {formatNumero(mes.verifiedCount)}{" "}
              {mes.verifiedCount === 1 ? "pedido" : "pedidos"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Este mes, marcado como pagado a mano</dt>
            <dd className="mt-0.5 font-medium tabular-nums">
              {plata(mes.manualCents)} · {formatNumero(mes.manualCount)}{" "}
              {mes.manualCount === 1 ? "pedido" : "pedidos"}
            </dd>
          </div>
        </dl>
      )}

      {mes.cancelledAfterPaidCount > 0 && (
        <p className="text-xs text-muted-foreground">
          Este mes {formatNumero(mes.cancelledAfterPaidCount)}{" "}
          {mes.cancelledAfterPaidCount === 1 ? "pedido pagado se cancelo" : "pedidos pagados se cancelaron"} despues
          ({plata(mes.cancelledAfterPaidCents)}). No suman como venta, y no hay registro de si se devolvio el dinero.
        </p>
      )}

      {(ventas.otherCurrencyPaidThisMonth > 0 || ventas.pending.otherCurrencyCount > 0) && (
        <p className="text-xs text-muted-foreground">
          Hay pedidos en otra moneda que no se suman a estas cifras ({ventas.currency}).
        </p>
      )}

      <Pendientes ventas={ventas} plata={plata} />
    </div>
  );
}

function TarjetaDeTramo({ tramo, plata }: { tramo: SalesPeriod; plata: (cents: number) => string }) {
  const actual = tramo.current;
  const cambio = textoDeVariacion(variacion(actual.paidTotalCents, tramo.previous.paidTotalCents));
  return (
    <div className="rounded-xl border border-border bg-background px-4 py-4">
      <p className="text-xs text-muted-foreground">{TITULO[tramo.kind]}</p>
      <p className="mt-2 text-lg font-semibold tabular-nums">{plata(actual.paidTotalCents)}</p>
      <p className="mt-1 text-xs text-muted-foreground tabular-nums">
        {formatNumero(actual.paidCount)} {actual.paidCount === 1 ? "pagado" : "pagados"}
        {actual.paidCount > 0 && ` · ticket ${plata(actual.averageTicketCents)}`}
      </p>
      <p className="mt-1 text-xs text-subtle">
        {cambio ? `${cambio} ${CONTRA_QUE[tramo.kind]}` : "Sin ventas en el tramo anterior para comparar"}
      </p>
    </div>
  );
}

function Pendientes({ ventas, plata }: { ventas: SalesOverview; plata: (cents: number) => string }) {
  const p = ventas.pending;
  const tramos = [
    { label: "Menos de 24 h", n: p.under24h, cents: p.under24hCents, alerta: false },
    { label: "De 1 a 3 dias", n: p.oneToThreeDays, cents: p.oneToThreeDaysCents, alerta: true },
    { label: "Mas de 3 dias", n: p.overThreeDays, cents: p.overThreeDaysCents, alerta: true },
  ];
  return (
    <section className="rounded-xl border border-border bg-background px-4 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">
          Pendientes de pago · {formatNumero(p.count)}
          {p.count > 0 && <span className="font-normal text-muted-foreground"> · {plata(p.totalCents)}</span>}
        </h3>
        {p.count > 0 && (
          <Link
            href={PEDIDOS_PENDIENTES}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            Ver pendientes
            <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        )}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Pedidos creados que nadie ha pagado, de cualquier fecha. No son una deuda: el cliente puede no pagarlos.
      </p>
      {p.count > 0 && (
        <ul className="mt-3 grid gap-2 sm:grid-cols-3">
          {tramos.map((t) => (
            <li
              key={t.label}
              className={cn(
                "rounded-lg px-3 py-2",
                t.alerta && t.n > 0 ? "bg-amber-50 dark:bg-amber-950/30" : "bg-muted/50",
              )}
            >
              <p className="text-xs text-muted-foreground">{t.label}</p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums">
                {formatNumero(t.n)}
                {t.n > 0 && <span className="ml-1 font-normal text-muted-foreground">· {plata(t.cents)}</span>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
