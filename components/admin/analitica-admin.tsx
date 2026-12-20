"use client";

import { AdminBarChart } from "@/components/admin/admin-bar-chart";
import { AdminFilterButton, AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { formatMoneda, formatNumero } from "@/lib/format";
import type { DayPoint, InboxMetrics, SalesDaily } from "@/types";

function segundosAHumanos(s: number | null) {
  if (s == null) return "—";
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.round(s / 60)} min`;
  return `${Math.round(s / 3600)} h`;
}

/**
 * El importe vendido por dia, como serie de la grafica de barras. La grafica
 * solo compara alturas; el campo se llama `conversations` por el tipo comun.
 */
function importePorDia(ventas: SalesDaily | null): DayPoint[] {
  return (ventas?.byDay ?? []).map((d) => ({ day: d.day, conversations: d.paidTotalCents }));
}

/**
 * Analitica de la Tienda.
 *
 * Las ventas llegan calculadas del servidor (GET /sales/daily): dias de
 * Colombia, la misma definicion de venta que Finanzas y el inicio de la Tienda,
 * y en la moneda principal del negocio sin mezclar otras.
 */
export function AnaliticaAdmin({
  metrics,
  days,
  ventas,
  puedeVerBandeja = true,
  toolbar,
  secciones,
  comercial,
}: {
  /** null = no se pudo cargar (o no se pidio: ver puedeVerBandeja). */
  metrics: InboxMetrics | null;
  days: number;
  /** null = el servidor no respondio: se dice, no se pintan ceros. */
  ventas: SalesDaily | null;
  /**
   * Si quien mira tiene la analitica de la bandeja (GET_ANALITICA). Con solo
   * ventas no se pide ni se muestra: antes la pagina se caia con el 403.
   */
  puedeVerBandeja?: boolean;
  /** El selector de periodo; sin el, solo se rotula. */
  toolbar?: React.ReactNode;
  /** Las pestanas de la analitica de la Tienda. */
  secciones?: React.ReactNode;
  /** La parte comercial (margen, canales, productos...); trae su propia lista de productos. */
  comercial?: React.ReactNode;
}) {
  const plata = (cents: number) => formatMoneda(cents, ventas?.currency ?? "COP");
  return (
    <AdminScroll>
      <AdminPageHeader
        title="Analitica"
        description="Ventas de tu tienda y atencion en la bandeja, con datos reales."
        toolbar={
          toolbar ?? (
            <div className="flex flex-wrap gap-2">
              <AdminFilterButton>{days} dias</AdminFilterButton>
            </div>
          )
        }
      />
      {secciones && <div className="mt-6">{secciones}</div>}

      <h2 className="mt-8 text-[15px] font-semibold">Ventas de la tienda</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Pedidos pagados o entregados, por la fecha del pago. Son ingresos: no descuentan costos.
      </p>
      {ventas == null ? (
        <p className="mt-3 rounded-xl border border-border bg-background px-4 py-4 text-sm text-muted-foreground">
          No pudimos cargar las ventas en este momento.
        </p>
      ) : (
        <>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total vendido", value: plata(ventas.totals.paidTotalCents) },
              { label: "Pedidos pagados", value: formatNumero(ventas.totals.paidCount) },
              {
                label: "Ticket promedio",
                value: ventas.totals.paidCount ? plata(ventas.totals.averageTicketCents) : "—",
              },
              {
                label: "Confirmado por la pasarela",
                value: ventas.totals.paidCount
                  ? `${Math.round((ventas.totals.verifiedCents / Math.max(1, ventas.totals.paidTotalCents)) * 100)} %`
                  : "—",
              },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-border bg-background px-4 py-4">
                <p className="text-xs text-muted-foreground">{k.label}</p>
                <p className="mt-2 text-lg font-semibold">{k.value}</p>
              </div>
            ))}
          </div>

          {ventas.totals.paidCount > 0 && (
            <p className="mt-3 text-xs text-muted-foreground">
              {plata(ventas.totals.verifiedCents)} los confirmo la pasarela ({formatNumero(ventas.totals.verifiedCount)})
              y {plata(ventas.totals.manualCents)} se marcaron como pagados a mano (
              {formatNumero(ventas.totals.manualCount)}).
              {ventas.totals.cancelledAfterPaidCount > 0 &&
                ` Ademas, ${formatNumero(ventas.totals.cancelledAfterPaidCount)} pagados se cancelaron despues (${plata(
                  ventas.totals.cancelledAfterPaidCents,
                )}): no suman, y no hay registro de reembolso.`}
            </p>
          )}

          {ventas.otherCurrencyPaid > 0 && (
            <p className="mt-2 text-xs text-muted-foreground">
              {formatNumero(ventas.otherCurrencyPaid)} pedidos en otra moneda no se suman ({ventas.currency}).
            </p>
          )}

          <section className="mt-6 space-y-3">
            <h3 className="text-sm font-medium text-muted-foreground">Importe vendido por dia</h3>
            <AdminBarChart
              points={importePorDia(ventas)}
              days={days}
              emptyMessage="Todavia no hay ventas pagadas en este periodo."
            />
          </section>

          {!comercial && ventas.top.length > 0 && (
            <section className="mt-6 space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground">Lo mas vendido</h3>
              <ul className="divide-y divide-border rounded-xl border border-border bg-background">
                {ventas.top.map((t) => (
                  <li key={t.productId} className="flex items-center justify-between px-4 py-3 text-sm">
                    <span>
                      {t.title} <span className="text-muted-foreground">x{t.quantity}</span>
                    </span>
                    <span className="tabular-nums">{plata(t.totalCents)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {comercial && <div className="mt-8">{comercial}</div>}

      {puedeVerBandeja && metrics == null && (
        <>
          <h2 className="mt-12 text-[15px] font-semibold">Atencion en la bandeja</h2>
          <p className="mt-3 rounded-xl border border-border bg-background px-4 py-4 text-sm text-muted-foreground">
            No pudimos cargar la atencion de la bandeja en este momento.
          </p>
        </>
      )}
      {puedeVerBandeja && metrics != null && <Bandeja metrics={metrics} days={days} />}
    </AdminScroll>
  );
}

/** La atencion en la bandeja: solo para quien tiene la analitica (GET_ANALITICA). */
function Bandeja({ metrics, days }: { metrics: InboxMetrics; days: number }) {
  return (
    <>
      <h2 className="mt-12 text-[15px] font-semibold">Atencion en la bandeja</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Conversaciones nuevas", value: String(metrics.newConversations) },
          { label: "Abiertas (ahora)", value: String(metrics.open) },
          /* Todas las archivadas hasta hoy, no las del periodo. */
          { label: "Archivadas (total)", value: String(metrics.resolved) },
          { label: "Respuesta mediana", value: segundosAHumanos(metrics.medianFirstReplySeconds) },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-border bg-background px-4 py-4">
            <p className="text-xs text-muted-foreground">{k.label}</p>
            <p className="mt-2 text-lg font-semibold">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          /* Mensajes que vio el cliente, sin notas internas ni campanas. Con la
             IA van los automaticos del cierre, que hoy no se pueden separar. */
          { label: "Mensajes de IA y automaticos", value: String(metrics.aiReplies) },
          { label: "Mensajes del equipo (fuldu + celular)", value: String(metrics.humanReplies) },
          { label: "% de IA y automaticos", value: `${metrics.aiShare}%` },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-border bg-background px-4 py-4">
            <p className="text-xs text-muted-foreground">{k.label}</p>
            <p className="mt-2 text-lg font-semibold">{k.value}</p>
          </div>
        ))}
      </div>

      <section className="mt-10 space-y-3">
        <h2 className="text-[15px] font-semibold">Conversaciones por dia</h2>
        <AdminBarChart
          points={metrics.byDay}
          days={days}
          emptyMessage="Todavia no hay conversaciones en este periodo."
        />
      </section>

      {metrics.byAgent.length > 0 && (
        <section className="mt-10 space-y-3">
          <h2 className="text-[15px] font-semibold">Carga por asesor</h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-background">
            {metrics.byAgent.map((a) => (
              <li key={a.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span>{a.name}</span>
                <span className="text-muted-foreground">{a.messages} respuestas</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
