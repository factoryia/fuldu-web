import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AgentExecutionRow, AgentsAnalytics, AnalyticsPage } from "@/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams("dias=30"),
}));

const { AgentesIa } = await import("./agentes-ia");

afterEach(cleanup);

const DATOS: AgentsAnalytics = {
  period: { from: "2026-10-08", to: "2026-11-06", days: 30 },
  dataSince: "2026-10-30T15:00:00Z",
  attributionSince: "2026-10-01T00:00:00Z",
  summary: { executions: 40, replied: 30, expected: 36, replyRate: 30 / 36, sent: 50, failed: 2, failedSendRate: 2 / 52 },
  previous: null,
  outcomes: [
    { group: "CONTESTADA", reason: null, executions: 30 },
    { group: "ABSORBIDA", reason: "NEWER_MESSAGE", executions: 4 },
    { group: "FALLO", reason: "SEND_FAILED", executions: 6 },
  ],
  daily: [
    { day: "2026-11-05", executions: null, replied: null, replyRate: null },
    { day: "2026-11-06", executions: 40, replied: 30, replyRate: 0.75 },
  ],
  byAgent: [{ agentId: "a1", name: "Ana", executions: 40, replied: 30, replyRate: 0.8, costMicroUsd: null }],
  times: {
    replied: 30,
    withFirstSend: 28,
    waitP50: 2,
    waitP90: 9,
    firstSendP50: 6,
    firstSendP90: 40,
    durationP50: 10,
    durationP90: 70,
  },
  tools: [
    {
      name: "buscar_productos",
      calls: 10,
      succeeded: 9,
      successRate: 0.9,
      durationP50Ms: 120,
      durationP90Ms: 2300,
      failures: { TIMEOUT: 1 },
    },
  ],
  coverage: null,
  costsAllowed: false,
  costs: null,
  channels: [],
  agents: [{ id: "a1", name: "Ana" }],
};

const DETALLE: AnalyticsPage<AgentExecutionRow> = {
  items: [
    {
      id: "e1",
      startedAt: "2026-11-06T15:00:00Z",
      finishedAt: "2026-11-06T15:00:10Z",
      agentId: "a1",
      agentName: "Ana",
      provider: "META",
      conversationId: "c1",
      group: "FALLO",
      outcome: "FAILED",
      reason: "SEND_FAILED",
      repliedBy: null,
      sent: 0,
      failed: 1,
      errorClass: "MetaError",
    },
  ],
  page: 0,
  size: 25,
  total: 1,
};

function pintar(over: Partial<AgentsAnalytics> = {}, detalle: AnalyticsPage<AgentExecutionRow> | null = DETALLE) {
  return render(
    <AgentesIa
      datos={{ ...DATOS, ...over }}
      detalle={detalle}
      dias={30}
      filtros={{ agente: null, canal: null }}
      grupo={null}
    />,
  );
}

describe("Analitica de agentes", () => {
  it("la tasa dice su denominador: las que le tocaban al agente", () => {
    pintar();
    expect(screen.getByText("83 %")).toBeTruthy();
    expect(screen.getByText("30 contestadas de 36 que le tocaban")).toBeTruthy();
    expect(screen.getByText("2 de 52 envios")).toBeTruthy();
  });

  it("lo que no se puede medir no sale en cero", () => {
    pintar();
    // Sin cobertura (periodo de antes de la captura) ni periodo anterior medido.
    expect(screen.getByText("sin datos en el periodo")).toBeTruthy();
    expect(screen.getByText("sin periodo anterior medido")).toBeTruthy();
    // Los datos empiezan dentro del periodo: se avisa.
    expect(screen.getByText(/empiezan el 30 oct/)).toBeTruthy();
    expect(screen.getAllByText(/: sin dato$/).length).toBeGreaterThan(0);
  });

  it("sin permiso de facturacion no muestra costos, ni la columna", () => {
    pintar();
    expect(screen.getByText(/permiso de Facturacion/)).toBeTruthy();
    expect(screen.queryByText("Costo de IA", { selector: "th" })).toBeNull();
  });

  it("con permiso muestra los costos y lo sin atribuir", () => {
    pintar({
      costsAllowed: true,
      costs: {
        totalMicroUsd: 1_250_000,
        attributedMicroUsd: 1_000_000,
        unattributedMicroUsd: 250_000,
        ownKeyMicroUsd: 0,
        executionsWithUsage: 20,
        perExecutionMicroUsd: 50_000,
        replyCalls: 25,
        retryCalls: 3,
      },
      byAgent: [{ agentId: "a1", name: "Ana", executions: 40, replied: 30, replyRate: 0.8, costMicroUsd: 1_000_000 }],
    });
    expect(screen.getByText("US$1,25")).toBeTruthy();
    expect(screen.getByText("US$0,2500")).toBeTruthy();
    expect(screen.getByText("Costo de IA", { selector: "th" })).toBeTruthy();
    expect(screen.getAllByText("US$1,00").length).toBeGreaterThan(0);
  });

  it("los desenlaces llevan sus motivos y enlazan al detalle filtrado", () => {
    pintar();
    // El del bloque de desenlaces y el del filtro del detalle llevan al mismo sitio.
    const fallaron = screen.getAllByRole("link", { name: "Fallaron" });
    expect(fallaron).toHaveLength(2);
    for (const a of fallaron) expect(a.getAttribute("href")).toBe("/analitica/agentes?dias=30&grupo=FALLO#detalle");
    expect(screen.getAllByText("No se pudo enviar").length).toBeGreaterThan(0);
  });

  it("el detalle abre el chat y dice los envios fallidos", () => {
    pintar();
    const fila = screen.getByRole("link", { name: "Abrir chat" }).closest("tr")!;
    expect(screen.getByRole("link", { name: "Abrir chat" }).getAttribute("href")).toBe("/inbox/c1");
    expect(within(fila).getByText("(1 fallidos)")).toBeTruthy();
    expect(within(fila).getByText("WhatsApp")).toBeTruthy();
  });

  it("si el detalle no cargo lo dice, y el resumen se ve igual", () => {
    pintar({}, null);
    expect(screen.getByText(/No pudimos cargar el detalle/)).toBeTruthy();
    expect(screen.getByText("83 %")).toBeTruthy();
  });

  it("los tiempos dicen sobre cuantas atenciones se calcularon", () => {
    pintar();
    expect(screen.getByText(/Sobre 28 de 30 contestadas/)).toBeTruthy();
    expect(screen.getByText("2,3 s")).toBeTruthy();
  });
});
