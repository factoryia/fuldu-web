import { describe, expect, it } from "vitest";

import { SIN_AGENTES, type AgentesDeLaBandeja } from "@/lib/inbox-agente";
import { impedimento, porResponder } from "@/lib/por-responder";
import type { Conversation } from "@/types";

const AHORA = new Date("2026-12-24T20:00:00Z").getTime();
const haceMin = (m: number) => new Date(AHORA - m * 60_000).toISOString();

function chat(id: string, min: number, extra: Partial<Conversation> = {}): Conversation {
  return {
    id,
    contactRef: "+573000000000",
    contactName: id,
    displayName: id,
    status: "OPEN",
    assignedTo: null,
    lastMessageAt: haceMin(min),
    lastInboundAt: haceMin(min),
    createdAt: haceMin(9999),
    lastMessagePreview: "Hola",
    lastMessageDirection: "INBOUND",
    lastMessageAuthor: "CONTACT",
    unread: true,
    followUpAt: null,
    followUpNote: null,
    tags: [],
    channel: "whatsapp",
    channelId: "ch1",
    ...extra,
  };
}

const CON_AGENTE: AgentesDeLaBandeja = {
  agentes: [{ channel: null }],
  canales: [{ id: "ch1", provider: "META", agentEnabled: true }],
};
const ids = (cs: Conversation[]) => cs.map((c) => c.id);

describe("porResponder", () => {
  it("deja solo los abiertos en que el cliente escribio de ultimo, el que mas espera primero", () => {
    const lista = [
      chat("nuevo", 5),
      chat("contestado", 50, { lastMessageDirection: "OUTBOUND" }),
      chat("viejo", 90),
      chat("resuelto", 100, { status: "RESOLVED" }),
    ];
    expect(ids(porResponder(lista, SIN_AGENTES, AHORA))).toEqual(["viejo", "nuevo"]);
  });

  it("no se mete con un chat que el agente esta por contestar", () => {
    const lista = [chat("recien", 2), chat("atascado", 20), chat("de una persona", 1, { assignedTo: "u1" })];
    expect(ids(porResponder(lista, CON_AGENTE, AHORA))).toEqual(["atascado", "de una persona"]);
  });

  it("los que necesitan plantilla van al final aunque lleven mas tiempo", () => {
    expect(ids(porResponder([chat("de hace dias", 5000), chat("de hoy", 60)], SIN_AGENTES, AHORA))).toEqual([
      "de hoy",
      "de hace dias",
    ]);
  });
});

describe("impedimento", () => {
  it("no hay ninguno con la ventana de WhatsApp abierta", () => {
    expect(impedimento(chat("a", 60), AHORA)).toBeNull();
  });
  it("lo hay con la ventana cerrada y en un correo", () => {
    expect(impedimento(chat("a", 25 * 60), AHORA)).toMatch(/plantilla/);
    expect(impedimento(chat("a", 5, { channel: "gmail" }), AHORA)).toMatch(/correo/);
  });
});
