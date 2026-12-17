import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { ConsumoIa, ModeloDeIa, PlanOffer } from "@/types";

import { MiPlan } from "./mi-plan";

/**
 * La pantalla del plan, en sus tres estados: con plan y cupo, con llave
 * propia, y sin plan. Lo que se comprueba es lo que el dueno viene a mirar:
 * cuanto lleva usado, que incluye y con que IA contesta su agente.
 */

const PLAN: PlanOffer = {
  id: "p1",
  title: "Profesional",
  description: "Pensado para equipos medianos",
  priceCents: 30_000_000,
  currency: "COP",
  period: "MONTHLY",
  periodMonths: 1,
  monthlyPriceCents: 30_000_000,
  modules: ["PQRS", "AGENDA"],
  maxAgents: 10,
  active: true,
};

const CONSUMO: ConsumoIa = {
  mes: "2026-09",
  usd: 4.5,
  usdLlavePropia: 0,
  porTipo: { CHAT: 4.5 },
  llamadas: 120,
  cupo: {
    conTope: true,
    llavePropia: false,
    cupoMensualUsd: 20,
    gastadoUsd: 4.5,
    saldoRecargasUsd: 0,
    disponibleUsd: 20,
    restanteUsd: 15.5,
    porcentaje: 22,
    cerca: false,
    agotado: false,
  },
};

const LLAVE_PROPIA: ModeloDeIa = {
  baseUrl: "https://api.openai.com",
  modelo: "gpt-4.1-mini",
  activo: true,
  pistaDeLaLlave: "****ab12",
};

afterEach(cleanup);

describe("la pagina de mi plan", () => {
  it("dice cuanto se usa de lo que da el plan", () => {
    render(
      <MiPlan
        plan={PLAN}
        desde="2026-09-02T00:00:00Z"
        consumo={CONSUMO}
        cupoIaUsd={20}
        usuarios={4}
        agentes={2}
        canales={3}
        modelo={null}
      />,
    );

    expect(screen.getByRole("heading", { name: "Profesional" })).toBeTruthy();
    // 4 de 10 usuarios: barra al 40% y cuantos quedan.
    expect(screen.getByRole("progressbar", { name: "Usuarios del equipo" }).getAttribute("aria-valuenow")).toBe("40");
    expect(screen.getByText("Te quedan 6.")).toBeTruthy();
    // El cupo de IA del plan, arriba, y la barra de consumo.
    expect(screen.getByText("US$ 20")).toBeTruthy();
    expect(screen.getByRole("progressbar", { name: "Cupo de IA usado" })).toBeTruthy();
  });

  it("separa lo que el plan incluye de lo que no", () => {
    render(
      <MiPlan plan={PLAN} desde={null} consumo={null} cupoIaUsd={null} usuarios={null} agentes={null} canales={null} modelo={null} />,
    );

    // PQRS y Agenda vienen en el plan; Productos no.
    const noIncluidos = screen.getAllByText("No incluido").length;
    expect(noIncluidos).toBeGreaterThan(0);
    const productos = screen.getByText("Productos").closest("li")!;
    expect(productos.textContent).toContain("No incluido");
    const agenda = screen.getByText("Agenda").closest("li")!;
    expect(agenda.textContent).not.toContain("No incluido");
    // Y sin cupo puesto, se dice que la IA no tiene tope.
    expect(screen.getByText("Sin tope")).toBeTruthy();
  });

  it("con llave propia lo dice, y sin ella ofrece los proveedores", () => {
    const { unmount } = render(
      <MiPlan plan={PLAN} desde={null} consumo={null} cupoIaUsd={20} usuarios={null} agentes={null} canales={null} modelo={LLAVE_PROPIA} />,
    );
    expect(screen.getByText("Tu agente usa tu propia IA")).toBeTruthy();
    expect(screen.getByText(/en OpenAI/)).toBeTruthy();
    unmount();

    render(
      <MiPlan plan={PLAN} desde={null} consumo={null} cupoIaUsd={20} usuarios={null} agentes={null} canales={null} modelo={null} />,
    );
    const openai = screen.getByRole("link", { name: /^OpenAI/ });
    expect(openai.getAttribute("href")).toBe("/ajustes/modelo?proveedor=openai");
  });

  it("sin plan, manda a elegir uno", () => {
    render(
      <MiPlan plan={null} desde={null} consumo={null} cupoIaUsd={null} usuarios={null} agentes={null} canales={null} modelo={null} />,
    );
    expect(screen.getByText("Todavía no tienes un plan")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Ver planes/ }).getAttribute("href")).toBe("#cambiar");
  });
});
