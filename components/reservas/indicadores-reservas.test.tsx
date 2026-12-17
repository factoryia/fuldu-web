import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { ReservationMetrics, ReservationOutcome } from "@/types";

import { IndicadoresReservas, porNombreDeCanal } from "./indicadores-reservas";

afterEach(cleanup);

function cierre(cancelled: number, noShow: number, arrived: number, unclosed: number): ReservationOutcome {
  const total = cancelled + noShow + arrived + unclosed;
  const conCierre = noShow + arrived;
  return {
    total,
    cancelled,
    noShow,
    arrived,
    unclosed,
    cancellationRate: total ? cancelled / total : null,
    noShowRate: conCierre ? noShow / conCierre : null,
    unclosedRate: total ? unclosed / total : null,
  };
}

const INDICADORES: ReservationMetrics = {
  from: "2026-09-30T05:00:00Z",
  to: "2026-10-29T15:00:00Z",
  days: 30,
  // 20 pasadas: 4 canceladas, 2 no vinieron de 10 con cierre, 6 sin cierre.
  past: cierre(4, 2, 8, 6),
  pastPreviousPeriod: cierre(2, 1, 9, 8),
  bySource: [
    { key: "AGENT", outcome: cierre(2, 1, 5, 4) },
    { key: "MANUAL", outcome: cierre(2, 1, 3, 2) },
  ],
  byWeekday: [
    { key: "SATURDAY", outcome: cierre(1, 1, 4, 2) },
    { key: "MONDAY", outcome: cierre(3, 1, 4, 4) },
  ],
  agent: {
    registered: 10,
    byAgent: 6,
    agentShare: 0.6,
    registeredPrevious: 10,
    byAgentPrevious: 5,
    agentSharePrevious: 0.5,
    byChannel: { META: 3, YCLOUD: 1, INSTAGRAM: 1 },
    withoutChannel: 1,
  },
};

describe("IndicadoresReservas", () => {
  it("suma los canales que se llaman igual", () => {
    expect(porNombreDeCanal({ META: 3, YCLOUD: 1, INSTAGRAM: 2, EMAIL: 0 })).toEqual([
      { nombre: "WhatsApp", n: 4 },
      { nombre: "Instagram", n: 2 },
    ]);
  });

  it("separa canceladas, no vinieron y sin cierre, con la inasistencia sobre las que tienen cierre", () => {
    render(<IndicadoresReservas indicadores={INDICADORES} />);

    expect(screen.getByText("20")).toBeTruthy();
    expect(screen.getByText("4 de 20")).toBeTruthy();
    expect(screen.getByText("2 de 10 con cierre")).toBeTruthy();
    expect(screen.getByText("6 confirmadas sin marcar")).toBeTruthy();
    expect(screen.getByText(/la inasistencia real puede ser mayor o menor/)).toBeTruthy();
    expect(
      screen.getByText("Frente a los 30 dias anteriores: cancelaciones +10 pts · inasistencia +10 pts"),
    ).toBeTruthy();
  });

  it("desglosa por origen y por dia de la semana, lunes primero", () => {
    render(<IndicadoresReservas indicadores={INDICADORES} />);

    expect(screen.getByText("Agente")).toBeTruthy();
    expect(screen.getByText("Equipo")).toBeTruthy();
    const dias = screen.getAllByText(/^(Lun|Sab)$/).map((n) => n.textContent);
    expect(dias).toEqual(["Lun", "Sab"]);
  });

  it("muestra la participacion del agente contra el periodo anterior y por canal", () => {
    render(<IndicadoresReservas indicadores={INDICADORES} />);

    expect(screen.getByText("de 10 registradas")).toBeTruthy();
    expect(screen.getByText("60 %")).toBeTruthy();
    expect(screen.getByText("Antes 50 % (5 de 10): +10 pts")).toBeTruthy();
    expect(screen.getByText("WhatsApp")).toBeTruthy();
    expect(screen.getByText("Sin canal identificado")).toBeTruthy();
    // No hay plata en las reservas: ni ingresos ni ocupacion.
    expect(screen.queryByText(/\$|ingreso|ocupacion/i)).toBeNull();
  });

  it("sin reservas pasadas ni registradas lo dice, y sin respuesta del servidor tambien", () => {
    render(
      <IndicadoresReservas
        indicadores={{
          ...INDICADORES,
          past: cierre(0, 0, 0, 0),
          bySource: [],
          byWeekday: [],
          agent: { ...INDICADORES.agent, registered: 0, byAgent: 0, agentShare: null, byChannel: {}, withoutChannel: 0 },
        }}
      />,
    );
    expect(screen.getByText("Ninguna reserva paso en el periodo.")).toBeTruthy();
    expect(screen.getByText("No se registro ninguna reserva en el periodo.")).toBeTruthy();
    cleanup();

    render(<IndicadoresReservas indicadores={null} />);
    expect(screen.getByText("No pudimos cargar los indicadores de reservas en este momento.")).toBeTruthy();
  });
});
