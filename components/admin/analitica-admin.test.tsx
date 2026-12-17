import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { InboxMetrics, SalesDaily, SalesTotals } from "@/types";

import { AnaliticaAdmin } from "./analitica-admin";

afterEach(cleanup);

const METRICAS: InboxMetrics = {
  fromDay: "2026-09-29",
  toDay: "2026-10-28",
  newConversations: 3,
  previousNewConversations: 2,
  open: 1,
  resolved: 9,
  medianFirstReplySeconds: 120,
  aiReplies: 5,
  humanReplies: 5,
  aiShare: 50,
  byDay: [],
  byAgent: [
    { id: "a1", name: "Ana", messages: 3 },
    { id: "a2", name: "Ana", messages: 2 },
  ],
};

const TOTALES: SalesTotals = {
  paidCount: 2,
  paidTotalCents: 4_000_000,
  averageTicketCents: 2_000_000,
  verifiedCount: 1,
  verifiedCents: 3_000_000,
  manualCount: 1,
  manualCents: 1_000_000,
  cancelledAfterPaidCount: 1,
  cancelledAfterPaidCents: 500_000,
};

const VENTAS: SalesDaily = {
  currency: "COP",
  fromDay: "2026-09-29",
  toDay: "2026-10-28",
  days: 30,
  totals: TOTALES,
  byDay: [
    { day: "2026-10-27", paidCount: 1, paidTotalCents: 1_000_000 },
    { day: "2026-10-28", paidCount: 1, paidTotalCents: 3_000_000 },
  ],
  top: [
    { productId: "p1", title: "Pan", quantity: 2, totalCents: 3_000_000 },
    { productId: "p2", title: "Pan", quantity: 1, totalCents: 1_000_000 },
  ],
  otherCurrencyPaid: 0,
};

describe("Analitica de la Tienda", () => {
  it("muestra las ventas que calcula el servidor, separando pasarela y pago a mano", () => {
    render(<AnaliticaAdmin metrics={METRICAS} days={30} ventas={VENTAS} />);

    expect(screen.getByText(/no descuentan costos/)).toBeTruthy();
    expect(screen.getByText("Confirmado por la pasarela")).toBeTruthy();
    // 30.000 de 40.000 los confirmo la pasarela.
    expect(screen.getByText("75 %")).toBeTruthy();
    expect(screen.getByText(/se marcaron como pagados a mano/)).toBeTruthy();
    // Pagados y despues cancelados: aparte, sin llamarlos reembolsos.
    expect(screen.getByText(/pagados se cancelaron despues/)).toBeTruthy();
    expect(screen.getByText(/no hay registro de reembolso/)).toBeTruthy();
    // Dos productos que se llaman igual son dos filas.
    expect(screen.getAllByText("Pan")).toHaveLength(2);
  });

  it("no suma otra moneda y pinta los montos en la del negocio", () => {
    render(
      <AnaliticaAdmin
        metrics={METRICAS}
        days={30}
        ventas={{ ...VENTAS, currency: "USD", otherCurrencyPaid: 3 }}
      />,
    );

    expect(screen.getByText(/3 pedidos en otra moneda no se suman/)).toBeTruthy();
    // El total sale en dolares, no como si fueran pesos.
    expect(screen.getAllByText(/US\$\s?40\.000/).length).toBeGreaterThan(0);
  });

  it("rotula la bandeja sin prometer lo que no mide", () => {
    render(<AnaliticaAdmin metrics={METRICAS} days={30} ventas={VENTAS} />);

    expect(screen.getByText("Archivadas (total)")).toBeTruthy();
    expect(screen.getByText("Mensajes de IA y automaticos")).toBeTruthy();
    expect(screen.queryByText("Resueltas")).toBeNull();
    expect(screen.queryByText("Respuestas IA")).toBeNull();
    // Dos asesoras que se llaman igual: dos filas.
    expect(screen.getAllByText("Ana")).toHaveLength(2);
  });

  it("si las ventas no cargan lo dice en vez de pintar ceros", () => {
    render(<AnaliticaAdmin metrics={METRICAS} days={30} ventas={null} />);

    expect(screen.getByText("No pudimos cargar las ventas en este momento.")).toBeTruthy();
    expect(screen.queryByText("Total vendido")).toBeNull();
  });
});
