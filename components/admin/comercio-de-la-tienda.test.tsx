import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { CommerceAnalytics, CommerceProductRow, AnalyticsPage } from "@/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const { ComercioDeLaTienda } = await import("./comercio-de-la-tienda");

afterEach(cleanup);

const DATOS: CommerceAnalytics = {
  period: { from: "2026-10-08", to: "2026-11-06", days: 30 },
  currency: "COP",
  dataSince: "2026-10-01T00:00:00Z",
  revenue: { sales: 4, totalCents: 6_000_000, shippingCents: 500_000, productsCents: 5_500_000, averageTicketCents: 1_500_000 },
  marginAllowed: true,
  margin: {
    revenueWithCostCents: 4_000_000,
    costCents: 2_400_000,
    marginCents: 1_600_000,
    marginRate: 0.4,
    coverage: 4 / 5.5,
    partial: true,
  },
  byChannel: [
    { origin: "STORE", provider: null, sales: 3, totalCents: 3_000_000, productsCents: 2_500_000, marginCents: 400_000, coverage: 0.4 },
    { origin: "CHAT", provider: "META", sales: 1, totalCents: 3_000_000, productsCents: 3_000_000, marginCents: 1_200_000, coverage: 1 },
  ],
  created: [
    { origin: "STORE", status: "PAID", orders: 2 },
    { origin: "STORE", status: "CANCELLED", orders: 3 },
    { origin: "CHAT", status: "FULFILLED", orders: 1 },
  ],
  cancellations: { beforePayment: 1, afterPayment: 1, withoutDate: 2 },
  deliveries: { delivered: 1, secondsP50: 86_400, secondsP90: 86_400 },
  shortfalls: { openOrders: 1, openUnits: 2, detected: 1, detectedUnits: 2 },
};

const PRODUCTOS: AnalyticsPage<CommerceProductRow> = {
  items: [
    { productId: "p1", title: "Crema", units: 8, revenueCents: 4_000_000, costCents: 2_400_000, marginCents: 1_600_000, coverage: 1 },
    { productId: "p2", title: "Jabon", units: 2, revenueCents: 1_100_000, costCents: 0, marginCents: 0, coverage: 0 },
    { productId: "p3", title: null, units: 1, revenueCents: 400_000, costCents: 0, marginCents: 0, coverage: 0 },
  ],
  page: 0,
  size: 25,
  total: 3,
};

describe("Comercio de la Tienda", () => {
  it("el margen es de lo que tiene costo y avisa cuando no cubre lo vendido", () => {
    render(<ComercioDeLaTienda datos={DATOS} productos={PRODUCTOS} base="/admin/analitica" />);
    const margen = screen.getByText("Margen bruto", { selector: "p" }).parentElement!;
    expect(within(margen).getByText("$ 16.000")).toBeTruthy();
    expect(within(margen).getByText("40 % de esas ventas")).toBeTruthy();
    expect(screen.getByText(/Solo el 73 % de lo vendido en productos tiene costo/)).toBeTruthy();
  });

  it("un producto sin costo no muestra margen inventado", () => {
    render(<ComercioDeLaTienda datos={DATOS} productos={PRODUCTOS} base="/admin/analitica" />);
    const jabon = screen.getByText("Jabon").closest("tr")!;
    expect(within(jabon).getByText("sin costo")).toBeTruthy();
    expect(within(jabon).getByText("—")).toBeTruthy();
    expect(screen.getByText("Producto borrado")).toBeTruthy();
  });

  it("sin permiso de costos no hay margen ni columnas de costo", () => {
    render(
      <ComercioDeLaTienda
        datos={{ ...DATOS, marginAllowed: false, margin: null, byChannel: DATOS.byChannel.map((c) => ({ ...c, marginCents: null, coverage: null })) }}
        productos={{ ...PRODUCTOS, items: PRODUCTOS.items.map((p) => ({ ...p, costCents: null, marginCents: null, coverage: null })) }}
        base="/admin/analitica"
      />,
    );
    expect(screen.getByText(/permiso de Costos de productos/)).toBeTruthy();
    expect(screen.queryByText("Costo", { selector: "th" })).toBeNull();
    expect(screen.queryByText("Margen", { selector: "th" })).toBeNull();
    expect(screen.queryByText("sin costo")).toBeNull();
  });

  it("los canales, los pedidos por estado y las cancelaciones sin fecha", () => {
    render(<ComercioDeLaTienda datos={DATOS} productos={PRODUCTOS} base="/admin/analitica" />);
    expect(screen.getByText("Chat · WhatsApp")).toBeTruthy();
    expect(screen.getAllByText("Tienda").length).toBeGreaterThan(0);
    expect(screen.getByText("Cancelados", { selector: "th" })).toBeTruthy();
    expect(screen.getByText(/2 creados en el periodo estan cancelados sin fecha/)).toBeTruthy();
    expect(screen.getByText(/mediana 1 dia/)).toBeTruthy();
  });

  it("en otra moneda pinta los montos en ella", () => {
    render(<ComercioDeLaTienda datos={{ ...DATOS, currency: "USD" }} productos={PRODUCTOS} base="/admin/analitica" />);
    expect(screen.getAllByText(/US\$\s?16\.000/).length).toBeGreaterThan(0);
  });

  it("si no cargo lo dice", () => {
    render(<ComercioDeLaTienda datos={null} productos={null} base="/admin/analitica" />);
    expect(screen.getByText("No pudimos cargar el detalle comercial en este momento.")).toBeTruthy();
    cleanup();
    render(<ComercioDeLaTienda datos={DATOS} productos={null} base="/admin/analitica" />);
    expect(screen.getByText("No pudimos cargar los productos vendidos en este momento.")).toBeTruthy();
  });
});
