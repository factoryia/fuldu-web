import { describe, expect, it } from "vitest";

import { agenteContestaEnElChat, agentesDeLaBandeja, SIN_AGENTES } from "./inbox-agente";
import type { AgentChannel, InboxChannel, InboxProvider } from "@/types";

/**
 * Si a un chat le contesta un agente, segun su canal.
 *
 * Los datos imitan a MvL: cinco agentes de "todos los canales" que en la
 * practica son de WhatsApp, un "Agente de Instagram", un numero de WhatsApp
 * por Meta, el viejo de YCloud y una cuenta de Instagram.
 */

const IG = { id: "canal-ig", provider: "INSTAGRAM" as const };
const WA = { id: "canal-wa", provider: "META" as const };
const YC = { id: "canal-yc", provider: "YCLOUD" as const };
const FB = { id: "canal-fb", provider: "FACEBOOK" as const };

function canal(c: { id: string; provider: InboxProvider }, agentEnabled = true): InboxChannel {
  return { ...c, accountRef: null, senderRef: null, connectedAt: "2026-09-10T02:17:24Z", agentEnabled };
}

function agente(channel: AgentChannel | null, extra: { enabled?: boolean; autoReply?: boolean } = {}) {
  return { channel, enabled: extra.enabled ?? true, autoReply: extra.autoReply ?? true };
}

const hiloIg = { channelId: IG.id, channel: "instagram" as const };
const hiloWa = { channelId: WA.id, channel: "whatsapp" as const };

describe("Instagram", () => {
  it("1. con su agente encendido y el canal en Agente, el chat de Instagram lo lleva un agente", () => {
    const bandeja = agentesDeLaBandeja([agente("INSTAGRAM"), agente("META")], [canal(IG), canal(WA)]);

    expect(agenteContestaEnElChat(hiloIg, bandeja)).toBe(true);
  });

  it("2. con el canal de Instagram en Persona deja de llevarlo, aunque haya agentes encendidos", () => {
    // Es el caso de MvL: los agentes de todos los canales siguen encendidos.
    const bandeja = agentesDeLaBandeja(
      [agente("INSTAGRAM"), agente(null), agente(null)],
      [canal(IG, false), canal(WA)],
    );

    expect(agenteContestaEnElChat(hiloIg, bandeja)).toBe(false);
  });

  it("2b. apagado el agente de Instagram, si los demas son de otros canales nadie contesta Instagram", () => {
    const bandeja = agentesDeLaBandeja(
      [agente("INSTAGRAM", { enabled: false }), agente("META")],
      [canal(IG), canal(WA)],
    );

    expect(agenteContestaEnElChat(hiloIg, bandeja)).toBe(false);
  });

  it("2c. apagado el agente de Instagram, los de todos los canales pasan a contestarlo: sigue siendo de un agente", () => {
    // La regla del servidor (AgentReplyService): sin agentes del canal,
    // contestan los de todos. Quitar el chip aqui seria mentir al reves.
    const bandeja = agentesDeLaBandeja(
      [agente("INSTAGRAM", { enabled: false }), agente(null)],
      [canal(IG), canal(WA)],
    );

    expect(agenteContestaEnElChat(hiloIg, bandeja)).toBe(true);
  });

  it("3. al volver a encender el canal o el agente, se recalcula y vuelve a llevarlo", () => {
    const agentes = [agente("INSTAGRAM"), agente("META")];

    expect(agenteContestaEnElChat(hiloIg, agentesDeLaBandeja(agentes, [canal(IG, false)]))).toBe(false);
    expect(agenteContestaEnElChat(hiloIg, agentesDeLaBandeja(agentes, [canal(IG, true)]))).toBe(true);

    const apagado = [agente("INSTAGRAM", { enabled: false }), agente("META")];
    expect(agenteContestaEnElChat(hiloIg, agentesDeLaBandeja(apagado, [canal(IG)]))).toBe(false);
    expect(agenteContestaEnElChat(hiloIg, agentesDeLaBandeja(agentes, [canal(IG)]))).toBe(true);
  });

  it("un agente que solo sugiere no contesta solo: no cuenta", () => {
    const bandeja = agentesDeLaBandeja([agente("INSTAGRAM", { autoReply: false })], [canal(IG)]);

    expect(agenteContestaEnElChat(hiloIg, bandeja)).toBe(false);
  });
});

describe("varios chats y varios canales", () => {
  it("5. Instagram en Persona no toca los chats de WhatsApp", () => {
    const bandeja = agentesDeLaBandeja([agente("INSTAGRAM"), agente("META")], [canal(IG, false), canal(WA)]);

    expect(agenteContestaEnElChat(hiloIg, bandeja)).toBe(false);
    expect(agenteContestaEnElChat(hiloWa, bandeja)).toBe(true);
  });

  it("5b. con dos cuentas de Instagram, la que esta en Persona no apaga a la otra", () => {
    const otra = { id: "canal-ig-2", provider: "INSTAGRAM" as const };
    const bandeja = agentesDeLaBandeja([agente("INSTAGRAM")], [canal(IG, false), canal(otra)]);

    expect(agenteContestaEnElChat(hiloIg, bandeja)).toBe(false);
    expect(agenteContestaEnElChat({ channelId: otra.id, channel: "instagram" }, bandeja)).toBe(true);
  });
});

describe("6. otros canales", () => {
  it("WhatsApp por Meta o por YCloud lo lleva el agente de WhatsApp, y no el de Instagram", () => {
    const soloWhatsapp = agentesDeLaBandeja([agente("META")], [canal(WA), canal(YC)]);
    const soloInstagram = agentesDeLaBandeja([agente("INSTAGRAM")], [canal(WA), canal(YC)]);

    expect(agenteContestaEnElChat(hiloWa, soloWhatsapp)).toBe(true);
    expect(agenteContestaEnElChat({ channelId: YC.id, channel: "whatsapp" }, soloWhatsapp)).toBe(true);
    expect(agenteContestaEnElChat(hiloWa, soloInstagram)).toBe(false);
  });

  it("WhatsApp con agentes de todos los canales sigue igual que antes", () => {
    const bandeja = agentesDeLaBandeja([agente(null), agente("INSTAGRAM")], [canal(WA), canal(IG)]);

    expect(agenteContestaEnElChat(hiloWa, bandeja)).toBe(true);
  });

  it("WhatsApp en Persona se apaga igual, con su propio interruptor", () => {
    const bandeja = agentesDeLaBandeja([agente(null)], [canal(WA, false), canal(IG)]);

    expect(agenteContestaEnElChat(hiloWa, bandeja)).toBe(false);
    expect(agenteContestaEnElChat(hiloIg, bandeja)).toBe(true);
  });

  it("Messenger es Facebook: lo lleva el agente de Facebook", () => {
    const bandeja = agentesDeLaBandeja([agente("FACEBOOK")], [canal(FB)]);

    expect(agenteContestaEnElChat({ channelId: FB.id, channel: "messenger" }, bandeja)).toBe(true);
  });

  it("el correo solo lo llevan los agentes de todos los canales", () => {
    const correo = { channelId: "canal-mail", channel: "gmail" as const };
    const bandeja = (agentes: ReturnType<typeof agente>[]) =>
      agentesDeLaBandeja(agentes, [canal({ id: "canal-mail", provider: "EMAIL" })]);

    expect(agenteContestaEnElChat(correo, bandeja([agente(null)]))).toBe(true);
    expect(agenteContestaEnElChat(correo, bandeja([agente("META")]))).toBe(false);
  });
});

describe("hilos sin canal conectado", () => {
  it("un hilo de un canal desconectado se decide por su tipo", () => {
    const viejoDeYcloud = { channelId: "canal-dado-de-baja", channel: "whatsapp" as const };
    const bandeja = agentesDeLaBandeja([agente("INSTAGRAM")], [canal(IG)]);

    expect(agenteContestaEnElChat(viejoDeYcloud, bandeja)).toBe(false);
    expect(agenteContestaEnElChat(viejoDeYcloud, agentesDeLaBandeja([agente(null)], []))).toBe(true);
  });

  it("un hilo anterior al multicanal sigue como antes: basta un agente cualquiera", () => {
    const viejo = { channelId: null, channel: null };

    expect(agenteContestaEnElChat(viejo, agentesDeLaBandeja([agente("INSTAGRAM")], []))).toBe(true);
    expect(agenteContestaEnElChat(viejo, SIN_AGENTES)).toBe(false);
  });

  it("un canal sin el campo agentEnabled cuenta como encendido, como nace en el servidor", () => {
    const sinCampo = { ...canal(IG), agentEnabled: undefined };

    expect(agenteContestaEnElChat(hiloIg, agentesDeLaBandeja([agente("INSTAGRAM")], [sinCampo]))).toBe(true);
  });
});
