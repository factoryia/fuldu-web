import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AnalyticsPage, InventoryAnalytics, StockMovementRow } from "@/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const { InventarioDeLaTienda } = await import("./inventario-de-la-tienda");

afterEach(cleanup);

const DATOS: InventoryAnalytics = {
  period: { from: "2026-10-31", to: "2026-11-06", days: 7 },
  movementsSince: "2026-11-02T14:00:00Z",
  shortfallsSince: "2026-11-02T14:00:00Z",
  byReason: [
    { reason: "SALE", movements: 3, inUnits: 0, outUnits: 9, shortfallUnits: 2 },
    { reason: "ADJUSTMENT", movements: 2, inUnits: 0, outUnits: 7, shortfallUnits: 0 },
  ],
  inUnits: 17,
  outUnits: 16,
  oversoldUnits: 2,
  oversoldOrders: 1,
  openShortfalls: { shortfalls: 1, orders: 1, units: 2 },
  closedShortfalls: [{ status: "CANCELLED", shortfalls: 1, units: 1 }],
  topMoved: [
    { productId: "p1", title: "Crema", movements: 5, unitsMoved: 27, unitsSold: 9 },
    { productId: "p2", title: null, movements: 1, unitsMoved: 2, unitsSold: 2 },
  ],
  currentStock: 7,
  evolution: [
    { day: "2026-10-31", stock: null },
    { day: "2026-11-01", stock: null },
    { day: "2026-11-02", stock: 14 },
    { day: "2026-11-03", stock: 12 },
    { day: "2026-11-04", stock: 5 },
    { day: "2026-11-05", stock: 0 },
    { day: "2026-11-06", stock: 7 },
  ],
};

const MOVIMIENTOS: AnalyticsPage<StockMovementRow> = {
  items: [
    {
      occurredAt: "2026-11-05T15:00:00Z",
      productId: "p1",
      product: "Crema",
      reason: "SALE",
      before: 5,
      after: 0,
      delta: -5,
      shortfall: 2,
      orderId: "o2",
      orderLabel: "P-0012",
      reference: null,
    },
    {
      occurredAt: "2026-11-04T16:00:00Z",
      productId: "p3",
      product: "Sin control",
      reason: "ADJUSTMENT",
      before: 4,
      after: null,
      delta: null,
      shortfall: 0,
      orderId: null,
      orderLabel: null,
      reference: null,
    },
  ],
  page: 0,
  size: 25,
  total: 2,
};

function pintar(over: Partial<InventoryAnalytics> = {}, producto: string | null = null) {
  return render(
    <InventarioDeLaTienda
      datos={{ ...DATOS, ...over }}
      movimientos={MOVIMIENTOS}
      dias={7}
      producto={producto}
      motivo={null}
      base="/admin/analitica/inventario"
    />,
  );
}

describe("Inventario de la Tienda", () => {
  it("la evolucion no inventa los dias antes del primer movimiento", () => {
    pintar();
    expect(screen.getAllByText(/: sin dato$/)).toHaveLength(2);
    expect(screen.getByText(/empiezan el 2 nov/)).toBeTruthy();
  });

  it("entradas, salidas y lo vendido sin stock", () => {
    pintar();
    expect(screen.getByText("17")).toBeTruthy();
    expect(screen.getByText("16")).toBeTruthy();
    expect(screen.getByText("en 1 pedidos")).toBeTruthy();
    expect(screen.getByText("2 vendidas sin stock")).toBeTruthy();
    expect(screen.getByText("Cancelados con el pedido en el periodo")).toBeTruthy();
  });

  it("el historial dice el pedido y lo que no se llevaba como sin control", () => {
    pintar();
    const venta = screen.getByText("P-0012").closest("tr")!;
    expect(within(venta).getByText("5 → 0")).toBeTruthy();
    expect(within(venta).getByText("Venta")).toBeTruthy();
    expect(screen.getByText("4 → sin control")).toBeTruthy();
  });

  it("filtra por producto desde lo mas movido, y un borrado se dice", () => {
    pintar();
    const enlaces = screen.getAllByRole("link", { name: "Ver solo este" });
    expect(enlaces[0].getAttribute("href")).toBe("/admin/analitica/inventario?dias=7&producto=p1");
    expect(screen.getByText("Producto borrado")).toBeTruthy();
    cleanup();
    pintar({}, "p1");
    expect(screen.getByText("Crema", { selector: "strong" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ver todos" }).getAttribute("href")).toBe("/admin/analitica/inventario?dias=7");
  });

  it("sin registro de faltantes no pinta ceros", () => {
    pintar({ shortfallsSince: null });
    expect(screen.getByText("Todavia no se registran faltantes.")).toBeTruthy();
  });

  it("si no cargo lo dice", () => {
    render(
      <InventarioDeLaTienda datos={null} movimientos={null} dias={7} producto={null} motivo={null} base="/x" />,
    );
    expect(screen.getByText("No pudimos cargar el inventario en este momento.")).toBeTruthy();
  });
});
