import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  AgentsAnalytics,
  AttentionAnalytics,
  CommerceAnalytics,
  InboxMetrics,
  InventoryAnalytics,
  SalesDaily,
  Session,
} from "@/types";

/**
 * Las paginas de la analitica de la Fase 3, llamadas como lo haria Next: que
 * permiso piden, que le piden al backend y que pasa si una parte falla.
 *
 * H12: /admin/analitica pedia la atencion de la bandeja (GET_ANALITICA) a
 * quien solo tenia ventas, y la pagina entera se caia con el 403.
 */
let permitidos = new Set<string>();
const pedidos = vi.fn();
const respuestas: Record<string, unknown> = {};
const fallan = new Set<string>();

class SinAcceso extends Error {
  constructor(readonly permiso: string) {
    super(`sin ${permiso}`);
  }
}

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: (a: string) => {
    throw new Error(`redirect ${a}`);
  },
  unstable_rethrow: (e: unknown) => {
    if (e instanceof Error && e.message.startsWith("redirect")) throw e;
  },
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
const USUARIO: Session = { businessId: "b1", role: "AGENT" } as unknown as Session;
vi.mock("@/lib/session", () => ({ getUser: async () => USUARIO, getSession: async () => null }));
vi.mock("@/lib/access", () => {
  const acceso = () => ({ role: "AGENT" as const, permissions: [...permitidos] });
  return {
    getAccess: async () => acceso(),
    requirePage: async (...algunos: string[]) => {
      if (!algunos.some((p) => permitidos.has(p))) throw new SinAcceso(algunos[0]);
      return acceso();
    },
  };
});
vi.mock("@/lib/session-guard", () => ({
  withValidSession: <T,>(consulta: () => Promise<T>) => consulta(),
}));
vi.mock("@/lib/api", async (importOriginal) => {
  const real = await importOriginal<Record<string, unknown>>();
  return Object.fromEntries(
    Object.entries(real).map(([nombre, valor]) => [
      nombre,
      typeof valor === "function" && /^[a-z]/.test(nombre)
        ? (...args: unknown[]) => {
            pedidos(nombre, ...args);
            if (fallan.has(nombre)) return Promise.reject(new Error(`403 en ${nombre}`));
            return nombre in respuestas
              ? Promise.resolve(respuestas[nombre])
              : Promise.reject(new Error(`sin respuesta para ${nombre}`));
          }
        : valor,
    ]),
  );
});

afterEach(() => {
  cleanup();
  pedidos.mockReset();
  fallan.clear();
  for (const k of Object.keys(respuestas)) delete respuestas[k];
});

const PERIODO = { from: "2026-10-08", to: "2026-11-06", days: 30 };

const METRICAS: InboxMetrics = {
  fromDay: "2026-10-08",
  toDay: "2026-11-06",
  newConversations: 3,
  previousNewConversations: 2,
  open: 1,
  resolved: 9,
  medianFirstReplySeconds: 120,
  aiReplies: 5,
  humanReplies: 5,
  aiShare: 50,
  byDay: [],
  byAgent: [],
};

const VENTAS: SalesDaily = {
  currency: "COP",
  fromDay: "2026-10-08",
  toDay: "2026-11-06",
  days: 30,
  totals: {
    paidCount: 0,
    paidTotalCents: 0,
    averageTicketCents: 0,
    verifiedCount: 0,
    verifiedCents: 0,
    manualCount: 0,
    manualCents: 0,
    cancelledAfterPaidCount: 0,
    cancelledAfterPaidCents: 0,
  },
  byDay: [],
  top: [],
  otherCurrencyPaid: 0,
};

const COMERCIO: CommerceAnalytics = {
  period: PERIODO,
  currency: "COP",
  dataSince: "2026-10-01T00:00:00Z",
  revenue: { sales: 0, totalCents: 0, shippingCents: 0, productsCents: 0, averageTicketCents: null },
  marginAllowed: false,
  margin: null,
  byChannel: [],
  created: [],
  cancellations: { beforePayment: 0, afterPayment: 0, withoutDate: 0 },
  deliveries: { delivered: 0, secondsP50: null, secondsP90: null },
  shortfalls: { openOrders: 0, openUnits: 0, detected: 0, detectedUnits: 0 },
};

const PAGINA_VACIA = { items: [], page: 0, size: 25, total: 0 };

function llamadas(nombre: string) {
  return pedidos.mock.calls.filter((c) => c[0] === nombre);
}

describe("/admin/analitica", () => {
  async function abrir(q: Record<string, string> = {}) {
    const { default: Pagina } = await import("./admin/analitica/page");
    return render(await Pagina({ searchParams: Promise.resolve(q) }));
  }

  function conVentas() {
    respuestas.getSalesDaily = VENTAS;
    respuestas.getCommerceAnalytics = COMERCIO;
    respuestas.getCommerceProducts = PAGINA_VACIA;
    respuestas.getMetrics = METRICAS;
  }

  it("H12: con ventas y sin analitica no pide la bandeja y la pagina se ve", async () => {
    permitidos = new Set(["GET_VENTAS"]);
    conVentas();
    await abrir({ dias: "90" });
    expect(llamadas("getMetrics")).toHaveLength(0);
    expect(llamadas("getCommerceAnalytics")[0][2]).toEqual({ days: 90 });
    expect(screen.queryByText("Atencion en la bandeja")).toBeNull();
    expect(screen.getByText("Margen bruto")).toBeTruthy();
    expect(screen.getByText(/permiso de Costos de productos/)).toBeTruthy();
    // Sin inventario, no ofrece su pestana.
    expect(screen.queryByRole("link", { name: "Inventario" })).toBeNull();
  });

  it("con analitica tambien muestra la bandeja; si falla, lo dice y el resto se ve", async () => {
    permitidos = new Set(["GET_VENTAS", "GET_ANALITICA", "GET_INVENTARIO"]);
    conVentas();
    await abrir();
    expect(llamadas("getMetrics")).toHaveLength(1);
    expect(screen.getByText("Atencion en la bandeja")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Inventario" }).getAttribute("href")).toBe(
      "/admin/analitica/inventario?dias=30",
    );
    cleanup();

    fallan.add("getMetrics");
    fallan.add("getCommerceProducts");
    await abrir();
    expect(screen.getByText("No pudimos cargar la atencion de la bandeja en este momento.")).toBeTruthy();
    expect(screen.getByText("No pudimos cargar los productos vendidos en este momento.")).toBeTruthy();
    expect(screen.getByText("Margen bruto")).toBeTruthy();
  });

  it("quien solo ve el inventario va a su pestana, no a sin acceso", async () => {
    permitidos = new Set(["GET_INVENTARIO"]);
    await expect(abrir({ dias: "7" })).rejects.toThrow("redirect /admin/analitica/inventario?dias=7");
    expect(pedidos).not.toHaveBeenCalled();
  });

  it("sin ventas ni inventario no pasa de la puerta", async () => {
    permitidos = new Set(["GET_ANALITICA"]);
    await expect(abrir()).rejects.toThrow(SinAcceso);
    expect(pedidos).not.toHaveBeenCalled();
  });
});

describe("/admin/analitica/inventario", () => {
  const INVENTARIO: InventoryAnalytics = {
    period: PERIODO,
    movementsSince: "2026-10-01T00:00:00Z",
    shortfallsSince: "2026-10-01T00:00:00Z",
    byReason: [],
    inUnits: 0,
    outUnits: 0,
    oversoldUnits: 0,
    oversoldOrders: 0,
    openShortfalls: { shortfalls: 0, orders: 0, units: 0 },
    closedShortfalls: [],
    topMoved: [],
    currentStock: 0,
    evolution: [],
  };

  async function abrir(q: Record<string, string> = {}) {
    const { default: Pagina } = await import("./admin/analitica/inventario/page");
    return render(await Pagina({ searchParams: Promise.resolve(q) }));
  }

  it("pide GET_INVENTARIO", async () => {
    permitidos = new Set(["GET_VENTAS"]);
    await expect(abrir()).rejects.toThrow(SinAcceso);
  });

  it("solo manda al backend filtros conocidos", async () => {
    permitidos = new Set(["GET_INVENTARIO"]);
    respuestas.getInventoryAnalytics = INVENTARIO;
    respuestas.getStockMovements = PAGINA_VACIA;
    const producto = "0b7c6a52-6a43-4c51-9d55-3f2c34a1d001";
    await abrir({ dias: "7", producto, motivo: "SALE", page: "2" });
    expect(llamadas("getInventoryAnalytics")[0][2]).toEqual({ days: 7, productId: producto });
    expect(llamadas("getStockMovements")[0][2]).toEqual({
      days: 7,
      productId: producto,
      reason: "SALE",
      page: 2,
      size: 25,
    });
    cleanup();
    pedidos.mockReset();
    await abrir({ dias: "500", producto: "x'; drop", motivo: "ROBO" });
    expect(llamadas("getStockMovements")[0][2]).toEqual({
      days: 30,
      productId: null,
      reason: null,
      page: 0,
      size: 25,
    });
  });
});

describe("/analitica/agentes y /analitica", () => {
  const AGENTES: AgentsAnalytics = {
    period: PERIODO,
    dataSince: "2026-10-01T00:00:00Z",
    attributionSince: "2026-10-01T00:00:00Z",
    summary: { executions: 0, replied: 0, expected: 0, replyRate: null, sent: 0, failed: 0, failedSendRate: null },
    previous: null,
    outcomes: [],
    daily: [],
    byAgent: [],
    times: {
      replied: 0,
      withFirstSend: 0,
      waitP50: null,
      waitP90: null,
      firstSendP50: null,
      firstSendP90: null,
      durationP50: null,
      durationP90: null,
    },
    tools: [],
    coverage: null,
    costsAllowed: false,
    costs: null,
    channels: [],
    agents: [],
  };

  it("los agentes piden GET_ANALITICA y pasan los filtros validos", async () => {
    const { default: Pagina } = await import("./analitica/agentes/page");
    permitidos = new Set(["GET_VENTAS"]);
    await expect(Pagina({ searchParams: Promise.resolve({}) })).rejects.toThrow(SinAcceso);

    permitidos = new Set(["GET_ANALITICA"]);
    respuestas.getAgentsAnalytics = AGENTES;
    respuestas.getAgentExecutions = PAGINA_VACIA;
    const agente = "0b7c6a52-6a43-4c51-9d55-3f2c34a1d002";
    render(
      await Pagina({ searchParams: Promise.resolve({ dias: "7", agente, canal: "no-es-id", grupo: "FALLO", page: "1" }) }),
    );
    expect(llamadas("getAgentsAnalytics")[0][2]).toEqual({ days: 7, agentId: agente, channelId: null });
    expect(llamadas("getAgentExecutions")[0][2]).toEqual({
      days: 7,
      agentId: agente,
      channelId: null,
      group: "FALLO",
      page: 1,
      size: 25,
    });
    expect(screen.getByRole("link", { name: "Agentes IA" }).getAttribute("aria-current")).toBe("page");
  });

  it("si la analitica de agentes falla, lo dice sin romper la pagina", async () => {
    const { default: Pagina } = await import("./analitica/agentes/page");
    permitidos = new Set(["GET_ANALITICA"]);
    fallan.add("getAgentsAnalytics");
    respuestas.getAgentExecutions = PAGINA_VACIA;
    render(await Pagina({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("No pudimos cargar la analitica de los agentes en este momento.")).toBeTruthy();
  });

  it("/analitica suma la atencion de la Fase 3 y, si falla, lo de siempre se ve", async () => {
    const { default: Pagina } = await import("./analitica/page");
    permitidos = new Set(["GET_ANALITICA"]);
    respuestas.getMetrics = METRICAS;
    fallan.add("getAttentionAnalytics");
    render(await Pagina({ searchParams: Promise.resolve({ dias: "7" }) }));
    expect(llamadas("getAttentionAnalytics")[0][2]).toEqual({ days: 7 });
    expect(screen.getByText("No pudimos cargar los tiempos de atencion en este momento.")).toBeTruthy();
    expect(screen.getByText("Nuevas")).toBeTruthy();
    cleanup();

    fallan.clear();
    respuestas.getAttentionAnalytics = {
      period: PERIODO,
      historySince: null,
      originSince: null,
      activity: { active: 0, attended: 0 },
      transitions: [],
      handoffsByAgent: [],
      closures: null,
      untilHandoff: null,
      speakers: [],
      inboundByHour: Array(24).fill(0),
      pqrsAllowed: false,
      pqrs: null,
      channels: [],
    } satisfies AttentionAnalytics;
    render(await Pagina({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("Conversaciones y tiempos")).toBeTruthy();
  });
});
