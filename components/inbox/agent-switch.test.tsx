import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AgentState } from "@/types";

vi.mock("@/lib/actions/inbox", () => ({ setAgentEnabledAction: vi.fn() }));
vi.mock("@/lib/toast", () => ({ toast: vi.fn() }));

const { AgentSwitch } = await import("./agent-switch");

afterEach(cleanup);

function pintar(estado: AgentState) {
  render(<AgentSwitch conversationId="c1" estado={estado} />);
  return screen.getByRole("switch");
}

describe("el interruptor del agente en el chat", () => {
  it("apagado sin la retoma: dura hasta que alguien lo encienda, como siempre", () => {
    const boton = pintar({ on: false, reason: "OFF", until: null });

    expect(boton.getAttribute("title")).toMatch(/hasta que lo enciendas/);
  });

  it("apagado con la retoma: dice cuando vuelve solo", () => {
    const boton = pintar({ on: false, reason: "OFF", until: "2030-01-15T20:30:00Z" });

    const titulo = boton.getAttribute("title") ?? "";
    expect(titulo).toMatch(/Vuelve solo el .* a las 3:30 pm/);
    expect(titulo).not.toMatch(/hasta que lo enciendas/);
  });

  it("la pausa del celular sigue diciendo hasta cuando espera", () => {
    const boton = pintar({ on: false, reason: "PHONE", until: "2030-01-15T20:30:00Z" });

    expect(boton.getAttribute("title")).toMatch(/Contestaron desde el celular/);
  });
});
