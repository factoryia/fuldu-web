import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  actividadReciente,
  cambioDeVolumen,
  canalesActivos,
  canalesConProblema,
  contadoresOperativos,
  mensajesDelPeriodo,
  oportunidadesDe,
  priorizarAtencion,
  saludoSegunHora,
} from "@/components/inicio/dashboard-data";
import type { Conversation, InboxChannel, InboxMetrics, InboxNow } from "@/types";

const AHORA: InboxNow = {
  waitingReply: 12,
  waitingOver15Min: 7,
  handedOffUnattended: 2,
  repliedToday: 30,
  withFollowUp: 4,
  withSalesTag: 5,
  withQuoteTag: 1,
  opportunities: 8,
  openByProvider: { META: 40, YCLOUD: 3, INSTAGRAM: 9 },
};

function metricas(parcial: Partial<InboxMetrics>): InboxMetrics {
  return {
    fromDay: "2026-10-22",
    toDay: "2026-10-28",
    newConversations: 0,
    previousNewConversations: 0,
    open: 0,
    resolved: 0,
    medianFirstReplySeconds: null,
    aiReplies: 0,
    humanReplies: 0,
    aiShare: 0,
    byDay: [],
    byAgent: [],
    ...parcial,
  };
}

function chat(parcial: Partial<Conversation>): Conversation {
  return {
    id: Math.random().toString(36).slice(2),
    contactRef: "573001112233",
    contactName: null,
    displayName: "Ana",
    status: "OPEN",
    assignedTo: null,
    lastMessageAt: new Date(Date.now() - 60_000).toISOString(),
    createdAt: new Date().toISOString(),
    lastMessagePreview: "Hola",
    lastMessageDirection: "OUTBOUND",
    lastMessageAuthor: "AI",
    unread: false,
    followUpAt: null,
    followUpNote: null,
    tags: [],
    ...parcial,
  } as Conversation;
}

function canal(parcial: Partial<InboxChannel>): InboxChannel {
  return {
    id: Math.random().toString(36).slice(2),
    provider: "META",
    accountRef: null,
    senderRef: null,
    connectedAt: new Date().toISOString(),
    ...parcial,
  };
}

describe("contadores del inicio", () => {
  it("salen tal cual del servidor, sin recalcularse sobre una muestra", () => {
    expect(contadoresOperativos(AHORA)).toEqual({
      esperando: 12,
      esperandoMas15: 7,
      derivadas: 2,
      respondidasHoy: 30,
    });
  });

  it("sin respuesta del servidor van en null, no en cero", () => {
    expect(contadoresOperativos(null)).toEqual({
      esperando: null,
      esperandoMas15: null,
      derivadas: null,
      respondidasHoy: null,
    });
  });
});

describe("cambio de volumen", () => {
  it("compara las nuevas con los dias anteriores de la misma longitud", () => {
    expect(cambioDeVolumen(metricas({ newConversations: 15, previousNewConversations: 10 }))).toBe(50);
    expect(cambioDeVolumen(metricas({ newConversations: 5, previousNewConversations: 10 }))).toBe(-50);
  });

  it("sin nada antes no inventa un porcentaje", () => {
    expect(cambioDeVolumen(metricas({ newConversations: 15, previousNewConversations: 0 }))).toBeNull();
    expect(cambioDeVolumen(null)).toBeNull();
  });
});

describe("mensajes del periodo", () => {
  it("son mensajes de IA y del equipo, sin porcentaje cuando no hubo ninguno", () => {
    expect(mensajesDelPeriodo(metricas({ aiReplies: 30, humanReplies: 70, aiShare: 30 }))).toEqual({
      total: 100,
      ia: 30,
      equipo: 70,
      pctIa: 30,
    });
    expect(mensajesDelPeriodo(metricas({}))?.pctIa).toBeNull();
    expect(mensajesDelPeriodo(null)).toBeNull();
  });
});

describe("canales", () => {
  it("cuentan las abiertas del servidor y marcan el permiso vencido; WhatsApp suma Meta y YCloud", () => {
    const filas = canalesActivos(
      [
        canal({ provider: "META" }),
        canal({ provider: "YCLOUD", tokenVencido: true }),
        canal({ provider: "INSTAGRAM" }),
      ],
      AHORA,
    );

    expect(filas).toEqual([
      expect.objectContaining({ nombre: "WhatsApp", conversaciones: 43, ok: false }),
      expect.objectContaining({ nombre: "Instagram", conversaciones: 9, ok: true }),
    ]);
  });

  it("sin datos del servidor el numero va en null, no en cero", () => {
    expect(canalesActivos([canal({ provider: "INSTAGRAM" })], null)[0]?.conversaciones).toBeNull();
  });

  it("los canales con el permiso vencido aparecen en la actividad reciente", () => {
    const problemas = canalesConProblema([canal({ provider: "INSTAGRAM", tokenVencido: true }), canal({})]);
    expect(problemas).toEqual([{ nombre: "Instagram", href: "/ajustes/cuentas/instagram" }]);

    const eventos = actividadReciente({ atencion: [], canalesProblema: problemas });
    expect(eventos[0]?.titulo).toBe("Canal con el permiso vencido");
  });
});

describe("oportunidades", () => {
  it("vienen contadas del servidor", () => {
    expect(oportunidadesDe(AHORA)).toEqual({ total: 8, etiquetaDeVenta: 5, seguimiento: 4, cotizacion: 1 });
    expect(oportunidadesDe(null).total).toBe(0);
  });
});

describe("recientes que piden atencion", () => {
  it("deja fuera los chats que no piden nada, aunque esten abiertos", () => {
    const contestado = chat({ lastMessageDirection: "OUTBOUND" });
    expect(priorizarAtencion([contestado])).toEqual([]);
  });

  it("asignar no es escalar: la etiqueta dice Asignada", () => {
    const asignado = chat({ assignedTo: "u1" });
    expect(priorizarAtencion([asignado])[0]?.etiqueta).toBe("Asignada");
  });

  it("el cliente que escribio de ultimo espera respuesta aunque alguien ya haya leido el chat", () => {
    const leido = chat({
      lastMessageDirection: "INBOUND",
      unread: false,
      lastMessageAt: new Date(Date.now() - 40 * 60_000).toISOString(),
    });
    const [fila] = priorizarAtencion([leido]);
    expect(fila?.estado).toBe("urgente");
    expect(fila?.etiqueta).toBe("Sin respuesta +15 min");
  });

  it("una etiqueta de venta o un seguimiento cuentan, con el mismo criterio que el servidor", () => {
    const conEtiqueta = chat({ tags: [{ id: "t", name: "Cotizacion enviada" } as Conversation["tags"][number]] });
    const conSeguimiento = chat({ followUpAt: new Date().toISOString() });
    const etiquetas = priorizarAtencion([conEtiqueta, conSeguimiento]).map((f) => f.etiqueta).sort();
    expect(etiquetas).toEqual(["Con seguimiento", "Etiqueta de venta"]);
  });

  it("los archivados no entran", () => {
    expect(priorizarAtencion([chat({ status: "RESOLVED", lastMessageDirection: "INBOUND" })])).toEqual([]);
  });
});

describe("saludoSegunHora", () => {
  const zonaOriginal = process.env.TZ;

  // Como en produccion: el servidor en UTC, cinco horas por delante de Colombia.
  beforeAll(() => {
    process.env.TZ = "UTC";
  });
  afterAll(() => {
    if (zonaOriginal === undefined) delete process.env.TZ;
    else process.env.TZ = zonaOriginal;
  });

  it.each([
    ["medianoche", "2026-12-21T05:00:00Z", "Buenos días"],
    ["11:59 a. m.", "2026-12-21T16:59:00Z", "Buenos días"],
    ["mediodia", "2026-12-21T17:00:00Z", "Buenas tardes"],
    ["5:16 p. m.", "2026-12-21T22:16:00Z", "Buenas tardes"],
    ["6:59 p. m.", "2026-12-21T23:59:00Z", "Buenas tardes"],
    ["7:00 p. m.", "2026-12-22T00:00:00Z", "Buenas noches"],
    ["11:59 p. m.", "2026-12-22T04:59:00Z", "Buenas noches"],
  ])("a las %s de Colombia", (_, instante, saludo) => {
    expect(saludoSegunHora(new Date(instante))).toBe(saludo);
  });
});
