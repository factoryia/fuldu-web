import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { SalesOverview, SalesPeriod, SalesTotals } from "@/types";

import { VentasResumen } from "./ventas-resumen";

afterEach(cleanup);

function totales(paidCount: number, paidTotalCents: number, extra: Partial<SalesTotals> = {}): SalesTotals {
  return {
    paidCount,
    paidTotalCents,
    averageTicketCents: paidCount ? Math.round(paidTotalCents / paidCount) : 0,
    verifiedCount: paidCount,
    verifiedCents: paidTotalCents,
    manualCount: 0,
    manualCents: 0,
    cancelledAfterPaidCount: 0,
    cancelledAfterPaidCents: 0,
    ...extra,
  };
}

function tramo(kind: SalesPeriod["kind"], actual: SalesTotals, anterior: SalesTotals): SalesPeriod {
  return { kind, from: "", to: "", previousFrom: "", previousTo: "", current: actual, previous: anterior };
}

const VENTAS: SalesOverview = {
  currency: "COP",
  today: tramo("HOY", totales(1, 5_000_000), totales(0, 0)),
  last7Days: tramo("ULTIMOS_7_DIAS", totales(3, 15_000_000), totales(2, 10_000_000)),
  month: tramo(
    "MES",
    totales(4, 20_000_000, {
      verifiedCount: 3,
      verifiedCents: 15_000_000,
      manualCount: 1,
      manualCents: 5_000_000,
      cancelledAfterPaidCount: 1,
      cancelledAfterPaidCents: 2_000_000,
    }),
    totales(4, 20_000_000),
  ),
  otherCurrencyPaidThisMonth: 0,
  pending: {
    count: 3,
    totalCents: 6_000_000,
    under24h: 1,
    under24hCents: 1_000_000,
    oneToThreeDays: 1,
    oneToThreeDaysCents: 2_000_000,
    overThreeDays: 1,
    overThreeDaysCents: 3_000_000,
    otherCurrencyCount: 0,
  },
};

describe("VentasResumen", () => {
  it("compara cada tramo con el anterior a la misma hora y no inventa variaciones sobre cero", () => {
    render(<VentasResumen ventas={VENTAS} />);

    expect(screen.getByText("+50 % vs los 7 dias anteriores")).toBeTruthy();
    expect(screen.getByText("igual vs el mes pasado a esta altura")).toBeTruthy();
    // Ayer a esta hora no hubo ventas: no hay porcentaje que dar.
    expect(screen.getByText("Sin ventas en el tramo anterior para comparar")).toBeTruthy();
  });

  it("separa lo confirmado por la pasarela de lo marcado a mano, y lo cancelado tras pagarse", () => {
    render(<VentasResumen ventas={VENTAS} />);

    expect(screen.getByText("Este mes, confirmado por la pasarela")).toBeTruthy();
    expect(screen.getByText("Este mes, marcado como pagado a mano")).toBeTruthy();
    expect(screen.getByText(/pedido pagado se cancelo/)).toBeTruthy();
    expect(screen.queryByText(/reembolso/i)).toBeNull();
    expect(screen.queryByText(/ganancia/i)).toBeNull();
  });

  it("muestra los pendientes por antiguedad con el enlace a la lista filtrada, sin llamarlos deuda", () => {
    render(<VentasResumen ventas={VENTAS} />);

    expect(screen.getByText("Menos de 24 h")).toBeTruthy();
    expect(screen.getByText("De 1 a 3 dias")).toBeTruthy();
    expect(screen.getByText("Mas de 3 dias")).toBeTruthy();
    expect(screen.getByText(/No son una deuda/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Ver pendientes/ }).getAttribute("href")).toBe(
      "/admin/pedidos?estado=PENDING",
    );
  });

  it("avisa de otra moneda en vez de sumarla", () => {
    render(<VentasResumen ventas={{ ...VENTAS, otherCurrencyPaidThisMonth: 2 }} />);

    expect(screen.getByText(/otra moneda que no se suman/)).toBeTruthy();
  });

  it("si el servidor no responde lo dice en vez de pintar ceros", () => {
    render(<VentasResumen ventas={null} />);

    expect(screen.getByText("No pudimos cargar las ventas en este momento.")).toBeTruthy();
    expect(screen.queryByText("Hoy")).toBeNull();
  });
});
