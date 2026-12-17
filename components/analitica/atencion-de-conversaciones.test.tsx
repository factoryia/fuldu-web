import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { AttentionAnalytics } from "@/types";

import { AtencionDeConversaciones } from "./atencion-de-conversaciones";

afterEach(cleanup);

const HORAS = Array.from({ length: 24 }, (_, i) => (i === 9 ? 5 : i === 17 ? 2 : 0));

const DATOS: AttentionAnalytics = {
  period: { from: "2026-10-08", to: "2026-11-06", days: 30 },
  historySince: "2026-10-01T00:00:00Z",
  originSince: "2026-10-20T15:00:00Z",
  activity: { active: 10, attended: 8 },
  transitions: [
    { type: "CONVERSATION_CLOSED", origin: "AUTO_CLOSE", count: 5 },
    { type: "CONVERSATION_CLOSED", origin: "MANUAL", count: 2 },
    { type: "CONVERSATION_HANDOFF", origin: "AGENT", count: 3 },
  ],
  handoffsByAgent: [
    { agentId: "a1", name: "Ana", handoffs: 2 },
    { agentId: null, name: null, handoffs: 1 },
  ],
  closures: { closures: 7, withStart: 5, resolvedByAi: 2, secondsP50: 3600, secondsP90: 7200 },
  untilHandoff: { handoffs: 3, withStart: 3, secondsP50: 120, secondsP90: 600 },
  speakers: [
    { origin: "AI_AGENT", messages: 30 },
    { origin: null, messages: 10 },
  ],
  inboundByHour: HORAS,
  pqrsAllowed: false,
  pqrs: null,
  channels: [],
};

describe("Conversaciones y tiempos", () => {
  it("resueltas por IA sobre los cierres con inicio conocido, y dice cuantos quedan fuera", () => {
    render(<AtencionDeConversaciones datos={DATOS} />);
    expect(screen.getByText("40 %")).toBeTruthy();
    expect(screen.getByText("2 de 5 cierres con inicio conocido")).toBeTruthy();
    expect(screen.getByText(/2 cierres no entran/)).toBeTruthy();
    expect(screen.getByText("8 recibieron respuesta (80 %)")).toBeTruthy();
  });

  it("sin historial no inventa tiempos ni resueltas", () => {
    render(<AtencionDeConversaciones datos={{ ...DATOS, historySince: null, closures: null, untilHandoff: null }} />);
    expect(screen.getByText("sin historial de cierres")).toBeTruthy();
    expect(screen.getByText("Todavia no hay datos de cierres y derivaciones.")).toBeTruthy();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(3);
  });

  it("quien escribe separa lo que no tiene autor y avisa desde cuando se guarda", () => {
    render(<AtencionDeConversaciones datos={DATOS} />);
    expect(screen.getByText("Sin dato de quien lo escribio")).toBeTruthy();
    expect(screen.getByText(/quien escribe cada mensaje empiezan el 20 oct/)).toBeTruthy();
    expect(screen.getByText("Sin agente anotado")).toBeTruthy();
  });

  it("las PQRS solo con su permiso", () => {
    render(<AtencionDeConversaciones datos={DATOS} />);
    expect(screen.queryByText("PQRS: primera gestion")).toBeNull();
    cleanup();
    render(
      <AtencionDeConversaciones
        datos={{
          ...DATOS,
          pqrsAllowed: true,
          pqrs: { created: 4, withFirstAction: 2, withoutData: 1, pending: 1, secondsP50: 3600, secondsP90: 7200 },
        }}
      />,
    );
    expect(screen.getByText("PQRS: primera gestion")).toBeTruthy();
    expect(screen.getByText("Gestionadas sin fecha")).toBeTruthy();
  });

  it("la carga por hora se pinta en hora de Colombia, de 0 a 23", () => {
    render(<AtencionDeConversaciones datos={DATOS} />);
    expect(screen.getByText("9:00 · 5")).toBeTruthy();
    expect(screen.getByText("17:00 · 2")).toBeTruthy();
  });
});
