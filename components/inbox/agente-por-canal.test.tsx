import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { agentesDeLaBandeja } from "@/lib/inbox-agente";
import { conteos, hilo, NEGOCIO } from "@/lib/pruebas/bandeja";
import type { AgentState, AiAgent, InboxChannel } from "@/types";

/**
 * "Agente" en la bandeja de MvL, chat por chat.
 *
 * La regresion: se ponia la cuenta de Instagram en "Persona" -o se apagaba su
 * agente- y los chats de Instagram seguian marcados "Agente" en la lista y
 * "Agente encendido" en la cabecera. La lista lo decidia con un solo dato del
 * negocio -"hay algun agente encendido"- y en MvL los agentes de WhatsApp
 * siempre lo estan; la cabecera no miraba el canal.
 */

vi.mock("@/lib/actions/inbox", () => ({
  deleteConversationsAction: vi.fn(),
  markReadManyAction: vi.fn(async () => ({ ok: true })),
  loadInboxPageAction: vi.fn(),
  setAgentEnabledAction: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/inbox",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const getAgentState = vi.fn<(id: string) => Promise<AgentState>>();
vi.mock("@/lib/api", () => ({ getAgentState: (id: string) => getAgentState(id) }));

const { InboxPanel } = await import("./inbox-panel");
const { AgentSwitchSlot } = await import("./agent-switch-lazy");

afterEach(cleanup);

const IG = { id: "c0000000-0000-4000-8000-0000000000ig", label: "@mauricioforeros" };
const WA = { id: "c0000000-0000-4000-8000-0000000000wa", label: "+573212341289" };

const karen = hilo(IG, "ig-karen", { id: "karen", displayName: "Karen", channel: "instagram" });
const luis = hilo(IG, "ig-luis", { id: "luis", displayName: "Luis", channel: "instagram" });
const ana = hilo(WA, "+573001112233", { id: "ana", displayName: "Ana", channel: "whatsapp" });
const tomada = hilo(IG, "ig-sara", { id: "sara", displayName: "Sara", channel: "instagram", assignedTo: "u2" });

// Una sola instancia de la pagina, como la que trae el layout: lo que cambia
// entre un refresco y otro son los agentes y los canales.
const ITEMS = [karen, luis, ana, tomada];

function canal(c: { id: string }, provider: InboxChannel["provider"], agentEnabled: boolean): InboxChannel {
  return { id: c.id, provider, accountRef: null, senderRef: null, connectedAt: "2026-09-29T16:35:09Z", agentEnabled };
}

function agente(nombre: string, channel: AiAgent["channel"], enabled = true): AiAgent {
  return {
    id: nombre, name: nombre, role: "", instructions: "", tone: "CERCANO", topics: "",
    autoReply: true, enabled, reception: false, createdAt: "2026-09-16T20:23:18Z", channel,
  };
}

/** Los agentes de MvL: los de WhatsApp son "de todos los canales". */
function agentesDeMvl(instagramEncendido = true) {
  return [
    agente("Inversion", null),
    agente("Crea Patrimonio", null),
    agente("Agente de Instagram", "INSTAGRAM", instagramEncendido),
  ];
}

function panel(agentes: ReturnType<typeof agentesDeLaBandeja>) {
  return (
    <InboxPanel
      conversations={ITEMS}
      counts={conteos(ITEMS.length)}
      businessId={NEGOCIO}
      currentUserId="u1"
      canDelete={false}
      teamNames={{ u2: "Mauricio" }}
      agentes={agentes}
    />
  );
}

/** Si la fila de ese contacto lleva el chip "Agente". */
function marcaAgente(nombre: string) {
  const fila = screen.getAllByRole("listitem").find((li) => li.textContent?.includes(nombre));
  if (!fila) throw new Error(`no hay fila de ${nombre}`);
  return within(fila).queryByTitle("La lleva un agente. En cuanto escribas, pasa a ti.") !== null;
}

describe("la fila: Instagram en Agente y en Persona", () => {
  it("1. con el canal en Agente, los chats de Instagram y WhatsApp salen como del agente", () => {
    render(panel(agentesDeLaBandeja(agentesDeMvl(), [canal(IG, "INSTAGRAM", true), canal(WA, "META", true)])));

    expect(marcaAgente("Karen")).toBe(true);
    expect(marcaAgente("Luis")).toBe(true);
    expect(marcaAgente("Ana")).toBe(true);
  });

  it("2, 4 y 5. al poner Instagram en Persona el chip se va de sus chats con el refresco, sin montar otra vez, y WhatsApp sigue", () => {
    const { rerender } = render(
      panel(agentesDeLaBandeja(agentesDeMvl(), [canal(IG, "INSTAGRAM", true), canal(WA, "META", true)])),
    );

    // Lo que trae router.refresh() tras el aviso del servidor: las mismas
    // conversaciones y el canal ya apagado.
    rerender(panel(agentesDeLaBandeja(agentesDeMvl(), [canal(IG, "INSTAGRAM", false), canal(WA, "META", true)])));

    expect(marcaAgente("Karen")).toBe(false);
    expect(marcaAgente("Luis")).toBe(false);
    expect(marcaAgente("Ana")).toBe(true);
  });

  it("3. al volver a Agente se recalcula y el chip vuelve", () => {
    const { rerender } = render(
      panel(agentesDeLaBandeja(agentesDeMvl(), [canal(IG, "INSTAGRAM", false), canal(WA, "META", true)])),
    );
    expect(marcaAgente("Karen")).toBe(false);

    rerender(panel(agentesDeLaBandeja(agentesDeMvl(), [canal(IG, "INSTAGRAM", true), canal(WA, "META", true)])));

    expect(marcaAgente("Karen")).toBe(true);
  });

  it("6. WhatsApp en Persona se apaga con su interruptor y no toca Instagram", () => {
    render(panel(agentesDeLaBandeja(agentesDeMvl(), [canal(IG, "INSTAGRAM", true), canal(WA, "META", false)])));

    expect(marcaAgente("Ana")).toBe(false);
    expect(marcaAgente("Karen")).toBe(true);
  });

  it("7. un chat tomado por alguien dice quien, con el canal como este", () => {
    render(panel(agentesDeLaBandeja(agentesDeMvl(), [canal(IG, "INSTAGRAM", false), canal(WA, "META", true)])));

    const sara = screen.getAllByRole("listitem").find((li) => li.textContent?.includes("Sara"))!;
    expect(within(sara).getByTitle("La atiende Mauricio")).toBeTruthy();
    expect(marcaAgente("Sara")).toBe(false);
  });
});

describe("la cabecera del chat", () => {
  beforeEach(() => getAgentState.mockReset());

  it("con el canal en Persona dice apagado, explica donde se enciende y no deja pulsar", async () => {
    getAgentState.mockResolvedValue({ on: false, reason: "CHANNEL", until: null });

    render(await AgentSwitchSlot({ conversationId: "karen" }));

    const boton = screen.getByRole("switch");
    expect(boton.getAttribute("aria-checked")).toBe("false");
    expect(boton.textContent).toContain("Agente apagado");
    expect((boton as HTMLButtonElement).disabled).toBe(true);
    expect(boton.getAttribute("title")).toContain("Ajustes > Cuentas");
  });

  it("4. un refresco con el estado nuevo cambia el boton sin recargar: antes se quedaba con el viejo", async () => {
    getAgentState.mockResolvedValueOnce({ on: true, reason: null, until: null });
    const { rerender } = render(await AgentSwitchSlot({ conversationId: "karen" }));
    expect(screen.getByRole("switch").textContent).toContain("Agente encendido");

    getAgentState.mockResolvedValueOnce({ on: false, reason: "CHANNEL", until: null });
    rerender(await AgentSwitchSlot({ conversationId: "karen" }));
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");

    getAgentState.mockResolvedValueOnce({ on: true, reason: null, until: null });
    rerender(await AgentSwitchSlot({ conversationId: "karen" }));
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
    expect((screen.getByRole("switch") as HTMLButtonElement).disabled).toBe(false);
  });

  it("7. las razones del chat se siguen diciendo como antes, y se puede pulsar", async () => {
    getAgentState.mockResolvedValue({ on: false, reason: "PERSON", until: null });

    render(await AgentSwitchSlot({ conversationId: "karen" }));

    const boton = screen.getByRole("switch") as HTMLButtonElement;
    expect(boton.textContent).toContain("Agente en pausa");
    expect(boton.disabled).toBe(false);
  });
});
