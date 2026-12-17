import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AiAgent, KnowledgeDocument } from "@/types";

const asignar = vi.fn();
vi.mock("@/lib/actions/knowledge", () => ({
  setAgentAction: (...args: unknown[]) => asignar(...args),
}));

const { AgentSelect } = await import("./agent-select");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const ANA = { id: "a1", name: "Ana Maria" } as AiAgent;
const JUANA = { id: "a2", name: "Juana atencion a mayoristas" } as AiAgent;

function documento(agentId: string | null): KnowledgeDocument {
  return {
    id: "d1",
    title: "Politicas y condiciones de venta al por mayor.pdf",
    source: "DOCUMENT",
    status: "INDEXED",
    usable: true,
    chunkCount: 5,
    failureReason: null,
    sendable: false,
    sendDescription: null,
    hasFile: true,
    quotable: true,
    agentId,
    createdAt: "2026-10-19T16:22:56Z",
    indexedAt: "2026-10-19T16:22:59Z",
    paymentInstrument: "GENERAL",
    looksLikePayment: false,
  };
}

const selector = () => screen.getByLabelText(/Agente que usa/) as HTMLSelectElement;

beforeEach(() => {
  asignar.mockReset();
});

afterEach(() => {
  cleanup();
});

/** Conocimiento: que agente usa cada documento (V228). */
describe("AgentSelect", () => {
  it("con un solo agente no hay nada que elegir", () => {
    const { container } = render(
      <AgentSelect businessId={NEGOCIO} document={documento(null)} agents={[ANA]} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("ofrece todos los agentes o uno solo, y marca el actual", () => {
    render(<AgentSelect businessId={NEGOCIO} document={documento(JUANA.id)} agents={[ANA, JUANA]} />);
    expect(Array.from(selector().options).map((o) => o.text)).toEqual([
      "Todos los agentes",
      "Solo Ana Maria",
      "Solo Juana atencion a mayoristas",
    ]);
    expect(selector().value).toBe(JUANA.id);
  });

  it("guarda el agente elegido, y null al volver a todos", async () => {
    asignar.mockResolvedValue({ ok: true });
    render(<AgentSelect businessId={NEGOCIO} document={documento(null)} agents={[ANA, JUANA]} />);

    fireEvent.change(selector(), { target: { value: JUANA.id } });
    await waitFor(() => expect(asignar).toHaveBeenCalledWith(NEGOCIO, "d1", JUANA.id));

    fireEvent.change(selector(), { target: { value: "" } });
    await waitFor(() => expect(asignar).toHaveBeenLastCalledWith(NEGOCIO, "d1", null));
  });

  it("avisa si el agente que lo usaba ya no existe", () => {
    render(<AgentSelect businessId={NEGOCIO} document={documento("borrado")} agents={[ANA]} />);
    expect(screen.getByText("Ningun agente lo esta usando")).toBeTruthy();
    expect(selector().value).toBe("borrado");
  });

  it("ensena el error del backend", async () => {
    asignar.mockResolvedValue({ ok: false, message: "Ese agente no existe en este negocio." });
    render(<AgentSelect businessId={NEGOCIO} document={documento(null)} agents={[ANA, JUANA]} />);
    fireEvent.change(selector(), { target: { value: ANA.id } });
    expect(await screen.findByText("Ese agente no existe en este negocio.")).toBeTruthy();
  });
});
