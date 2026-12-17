import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { PqrsMetrics, PqrsModule, ResolutionDistribution } from "@/types";

import { IndicadoresPqrs, nombreDeArea } from "./indicadores-pqrs";

afterEach(cleanup);

const AREAS = [{ key: "cartera", label: "Cartera" }] as PqrsModule[];

const NINGUNA: ResolutionDistribution = { count: 0, medianSeconds: null, p90Seconds: null };

const INDICADORES: PqrsMetrics = {
  resolution: {
    fromDay: "2026-07-31",
    toDay: "2026-10-28",
    days: 90,
    // Mediana 2 h, p90 3 dias.
    resolved: { count: 12, medianSeconds: 7_200, p90Seconds: 259_200 },
    closed: { count: 2, medianSeconds: 3_600, p90Seconds: 3_600 },
    resolvedPreviousPeriod: { count: 8, medianSeconds: 3_600, p90Seconds: 7_200 },
    byType: [
      { key: "QUEJA", resolution: { count: 9, medianSeconds: 7_200, p90Seconds: 7_200 } },
      { key: "PETICION", resolution: { count: 3, medianSeconds: 3_600, p90Seconds: 3_600 } },
    ],
    byArea: [{ key: "cartera", resolution: { count: 12, medianSeconds: 7_200, p90Seconds: 259_200 } }],
  },
  pending: {
    total: 6,
    under2Days: 1,
    twoTo7Days: 2,
    over7Days: 3,
    byArea: [
      { area: "cartera", under2Days: 1, twoTo7Days: 2, over7Days: 1, total: 4 },
      { area: null, under2Days: 0, twoTo7Days: 0, over7Days: 2, total: 2 },
    ],
  },
};

describe("IndicadoresPqrs", () => {
  it("nombra las areas por su etiqueta y deja aparte los casos sin area", () => {
    expect(nombreDeArea("cartera", AREAS)).toBe("Cartera");
    expect(nombreDeArea("borrada", AREAS)).toBe("borrada");
    expect(nombreDeArea(null, AREAS)).toBe("Sin area");
  });

  it("muestra los pendientes por antiguedad y por area, con acceso a la lista", () => {
    render(<IndicadoresPqrs indicadores={INDICADORES} areas={AREAS} />);

    expect(screen.getByText("Pendientes hoy · 6")).toBeTruthy();
    expect(screen.getByText("Menos de 2 dias")).toBeTruthy();
    expect(screen.getByText("Mas de 7 dias")).toBeTruthy();
    expect(screen.getByText("Cartera")).toBeTruthy();
    expect(screen.getByText("Sin area")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Ver los casos pendientes/ }).getAttribute("href")).toBe("#casos");
  });

  it("da mediana y p90 de las resueltas, y las cerradas aparte", () => {
    render(<IndicadoresPqrs indicadores={INDICADORES} areas={AREAS} />);

    expect(screen.getAllByText("2 h").length).toBeGreaterThan(0);
    expect(screen.getByText("3 dias")).toBeTruthy();
    expect(screen.getByText("Mediana +100 % frente a los 90 dias anteriores")).toBeTruthy();
    expect(screen.getByText(/2 casos se cerraron sin resolverse/)).toBeTruthy();
    // Dos tipos: se desglosa. Una sola area: no hay nada que comparar.
    expect(screen.getByText("Queja")).toBeTruthy();
    expect(screen.queryByText("Por area")).toBeNull();
    // Sin plazo configurado no hay "vencidas" ni "incumplidas".
    expect(screen.queryByText(/vencid|incumpl/i)).toBeNull();
  });

  it("avisa cuando son pocos casos y dice cuando no hubo ninguno", () => {
    const pocos: PqrsMetrics = {
      ...INDICADORES,
      resolution: { ...INDICADORES.resolution, resolved: { count: 2, medianSeconds: 60, p90Seconds: 60 } },
    };
    render(<IndicadoresPqrs indicadores={pocos} areas={AREAS} />);
    expect(screen.getByText(/pocos casos: tomalo con cautela/)).toBeTruthy();
    cleanup();

    const ninguno: PqrsMetrics = {
      ...INDICADORES,
      resolution: { ...INDICADORES.resolution, resolved: NINGUNA, closed: NINGUNA, byType: [], byArea: [] },
    };
    render(<IndicadoresPqrs indicadores={ninguno} areas={AREAS} />);
    expect(screen.getByText("Ningun caso resuelto en el periodo.")).toBeTruthy();
  });

  it("si el servidor no responde lo dice en vez de pintar ceros", () => {
    render(<IndicadoresPqrs indicadores={null} areas={AREAS} />);

    expect(screen.getByText("No pudimos cargar los indicadores de PQRS en este momento.")).toBeTruthy();
  });
});
