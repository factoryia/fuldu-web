import { describe, expect, it } from "vitest";

import type { InboxChannel, InboxNow, PqrsMetrics, SalesOverview, UsoDeWhatsapp } from "@/types";

import { queAtender } from "./que-atender";

const BANDEJA_AL_DIA: InboxNow = {
  waitingReply: 3,
  waitingOver15Min: 0,
  handedOffUnattended: 0,
  repliedToday: 10,
  withFollowUp: 0,
  withSalesTag: 0,
  withQuoteTag: 0,
  opportunities: 0,
  openByProvider: {},
};

const SIN_PENDIENTES: SalesOverview["pending"] = {
  count: 0,
  totalCents: 0,
  under24h: 0,
  under24hCents: 0,
  oneToThreeDays: 0,
  oneToThreeDaysCents: 0,
  overThreeDays: 0,
  overThreeDaysCents: 0,
  otherCurrencyCount: 0,
};

function ventas(pending: Partial<SalesOverview["pending"]>, currency = "COP"): SalesOverview {
  return { currency, pending: { ...SIN_PENDIENTES, ...pending } } as SalesOverview;
}

function pqrs(pending: Partial<PqrsMetrics["pending"]>): PqrsMetrics {
  return {
    pending: { total: 0, under2Days: 0, twoTo7Days: 0, over7Days: 0, byArea: [], ...pending },
  } as PqrsMetrics;
}

function canal(provider: InboxChannel["provider"], extra: Partial<InboxChannel> = {}): InboxChannel {
  return { id: provider, provider, accountRef: null, senderRef: null, connectedAt: "", ...extra };
}

describe("queAtender", () => {
  it("con todo al dia no hay avisos, y dice que reviso", () => {
    const r = queAtender({
      bandeja: BANDEJA_AL_DIA,
      ventas: ventas({ count: 2, under24h: 2, under24hCents: 100 }),
      pqrs: pqrs({ total: 1, under2Days: 1 }),
      canales: [canal("META")],
      usoDeWhatsapp: { gratisPorMes: 1000, canales: [] },
    });

    expect(r.avisos).toEqual([]);
    expect(r.revisado).toEqual(["los canales", "el pago de WhatsApp", "los chats", "los pedidos", "las PQRS"]);
    expect(r.sinRevisar).toEqual([]);
  });

  it("avisa de clientes esperando y derivadas sin atender, con el conteo del servidor", () => {
    const r = queAtender({ bandeja: { ...BANDEJA_AL_DIA, waitingOver15Min: 4, handedOffUnattended: 1 } });

    expect(r.avisos.map((a) => a.titulo)).toEqual([
      "4 clientes esperan respuesta hace mas de 15 minutos",
      "1 chat derivado a una persona sin atender",
    ]);
    expect(r.avisos.every((a) => a.href === "/inbox" && a.nivel === "alta")).toBe(true);
  });

  it("avisa de pedidos sin pagar de mas de 24 horas con su monto, en la moneda del negocio", () => {
    const r = queAtender({
      bandeja: BANDEJA_AL_DIA,
      ventas: ventas(
        { count: 4, under24h: 1, oneToThreeDays: 2, oneToThreeDaysCents: 1_000, overThreeDays: 1, overThreeDaysCents: 500 },
        "USD",
      ),
    });

    const [aviso] = r.avisos;
    expect(aviso.titulo).toBe("3 pedidos sin pagar hace mas de 24 horas");
    expect(aviso.texto).toMatch(/^1 de mas de 3 dias\./);
    expect(aviso.texto).toMatch(/US\$\s?15,00/);
    expect(aviso.texto).toMatch(/no es una deuda/);
    expect(aviso.href).toBe("/admin/pedidos?estado=PENDING");
  });

  it("avisa de PQRS de mas de 2 dias y no las llama vencidas", () => {
    const r = queAtender({ bandeja: BANDEJA_AL_DIA, pqrs: pqrs({ total: 5, under2Days: 2, twoTo7Days: 2, over7Days: 1 }) });

    const [aviso] = r.avisos;
    expect(aviso.titulo).toBe("3 PQRS abiertas hace mas de 2 dias");
    expect(aviso.texto).toMatch(/^1 con mas de 7 dias\./);
    expect(aviso.href).toBe("/pqrs#casos");
    expect(`${aviso.titulo} ${aviso.texto}`).not.toMatch(/vencid/i);
  });

  it("un modulo apagado o una pantalla sin permiso no se revisa ni se nombra", () => {
    const r = queAtender({ bandeja: BANDEJA_AL_DIA });

    expect(r.avisos).toEqual([]);
    expect(r.revisado).toEqual(["los chats"]);
  });

  it("lo que no se pudo leer no se da por bueno", () => {
    const r = queAtender({ bandeja: null, ventas: null, pqrs: null, canales: null, usoDeWhatsapp: null });

    expect(r.avisos).toEqual([]);
    expect(r.revisado).toEqual([]);
    expect(r.sinRevisar).toEqual(["los canales", "el pago de WhatsApp", "los chats", "los pedidos", "las PQRS"]);
  });

  it("un aviso por tipo de canal: lo vencido gana a lo que esta por vencer", () => {
    const r = queAtender({
      bandeja: BANDEJA_AL_DIA,
      canales: [
        canal("META", { tokenVencido: true }),
        canal("YCLOUD", { diasParaVencer: 3 }),
        canal("INSTAGRAM", { diasParaVencer: 1 }),
        canal("EMAIL", { diasParaVencer: 30 }),
      ],
    });

    expect(r.avisos.map((a) => [a.nivel, a.titulo, a.href])).toEqual([
      ["alta", "WhatsApp dejo de recibir mensajes", "/ajustes/cuentas/whatsapp"],
      ["media", "El permiso de Instagram vence en 1 dia", "/ajustes/cuentas/instagram"],
    ]);
  });

  it("avisa cuando Meta frena los envios por falta de pago", () => {
    const uso: UsoDeWhatsapp = {
      gratisPorMes: 1000,
      canales: [
        {
          channelId: "c1",
          numero: "+57 300 000 0000",
          mes: "2026-10",
          respuestas: 10,
          gratisRestantes: 990,
          respuestasCobradas: 0,
          plantillas: 2,
          cercaDelLimite: false,
          faltaDePagoDesde: "2026-10-20T15:00:00Z",
        },
      ],
    };
    const r = queAtender({ bandeja: BANDEJA_AL_DIA, usoDeWhatsapp: uso });

    const [aviso] = r.avisos;
    expect(aviso.nivel).toBe("alta");
    expect(aviso.texto).toMatch(/20 de octubre/);
    expect(aviso.texto).toMatch(/\+57 300 000 0000/);
    expect(aviso.href).toBe("/ajustes/cuentas/whatsapp");
  });

  it("primero lo que no funciona o tiene a alguien esperando, despues lo que se enfria", () => {
    const r = queAtender({
      bandeja: { ...BANDEJA_AL_DIA, waitingOver15Min: 1 },
      ventas: ventas({ count: 1, overThreeDays: 1, overThreeDaysCents: 100 }),
      canales: [canal("INSTAGRAM", { diasParaVencer: 2 }), canal("META", { tokenVencido: true })],
    });

    expect(r.avisos.map((a) => a.id)).toEqual([
      "canal-vencido-WhatsApp",
      "clientes-esperando",
      "canal-por-vencer-Instagram",
      "pedidos-pendientes",
    ]);
  });
});
