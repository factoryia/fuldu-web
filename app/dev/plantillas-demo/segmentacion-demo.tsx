"use client";

import {
  Segmentacion,
  type AccionesDeSegmentacion,
} from "@/components/plantillas/segmentacion/segmentacion";
import type { AccionesDeCampana } from "@/components/plantillas/campanas/preparar-envio";
import { AJUSTES_DEMO } from "./envios-demo";
import { hoyEn, sumarDias } from "@/lib/segmentacion";
import type {
  Message,
  SegmentationOptions,
  SegmentConversation,
  Tag,
} from "@/types";

/**
 * La segmentacion de chats con datos de prueba y acciones falsas en el
 * navegador: sin backend y sin servidor de acciones. Solo para mirar.
 */
const NOMBRES = [
  "Laura Gomez",
  "Andres Rios",
  "Camila Torres",
  "Julian Perez",
  "Valentina Diaz",
  "Santiago Ruiz",
];

export function DemoDeSegmentacion({
  etiquetas,
  numeros,
  falla,
  muchos,
}: {
  etiquetas: Tag[];
  numeros: number;
  falla: boolean;
  muchos: boolean;
}) {
  const opciones: SegmentationOptions = {
    timeZone: "America/Bogota",
    maxResults: 2000,
    pageSize: 25,
    channels: [
      { id: "ch-1", number: "+57 321 234 1289" },
      { id: "ch-2", number: "+57 318 846 3958" },
    ].slice(0, numeros),
  };

  const hoy = hoyEn(opciones.timeZone);
  const todas: SegmentConversation[] = Array.from({ length: 63 }, (_, i) => {
    const dia = sumarDias(hoy, -(i % 40));
    return {
      id: `demo-${i}`,
      name:
        i % 7 === 3
          ? `+57 *** *** ${String(4000 + i)}`
          : `${NOMBRES[i % NOMBRES.length]} ${i}`,
      phone: `+57 *** *** ${String(4000 + i)}`,
      status: i % 5 === 0 ? "RESOLVED" : "OPEN",
      lastInboundAt: `${dia}T${String(8 + (i % 10)).padStart(2, "0")}:15:00-05:00`,
      channel: opciones.channels[i % opciones.channels.length] ?? null,
      tags: etiquetas
        .filter((_, j) => (i + j) % 3 === 0)
        .map(({ id, name, color }) => ({ id, name, color })),
    };
  });

  const espera = () => new Promise((r) => setTimeout(r, 600));

  const acciones: AccionesDeSegmentacion = {
    async buscar(_b, f) {
      await espera();
      if (falla)
        return {
          ok: false,
          mensaje: "No se pudo hacer la busqueda. Intentalo de nuevo.",
        };
      if (muchos) {
        return {
          ok: true,
          valor: {
            total: 5123,
            exceedsLimit: true,
            ids: [],
            items: [],
            from: "",
            to: "",
          },
        };
      }
      const elegidas = new Set(f.etiquetas);
      const cumplen = todas.filter((c) => {
        const dia = c.lastInboundAt!.slice(0, 10);
        if (dia < f.desde || dia > f.hasta) return false;
        if (f.canal && c.channel?.id !== f.canal) return false;
        const suyas = c.tags.filter((t) => elegidas.has(t.id)).length;
        return f.coincidencia === "all" ? suyas === elegidas.size : suyas > 0;
      });
      return {
        ok: true,
        valor: {
          total: cumplen.length,
          exceedsLimit: false,
          ids: cumplen.map((c) => c.id),
          items: cumplen.slice(0, opciones.pageSize),
          from: `${f.desde}T05:00:00Z`,
          to: `${sumarDias(f.hasta, 1)}T05:00:00Z`,
        },
      };
    },
    async filas(_b, ids) {
      await espera();
      return { ok: true, valor: todas.filter((c) => ids.includes(c.id)) };
    },
    async mensajes(id) {
      await espera();
      const chat = todas.find((c) => c.id === id);
      const mensajes: Message[] = [
        mensaje(
          "m1",
          "INBOUND",
          "CONTACT",
          "Hola, vi el anuncio y quiero saber mas del plan.",
          chat,
        ),
        mensaje(
          "m2",
          "OUTBOUND",
          "AI",
          "Con gusto. Te cuento como funciona y que necesitas para empezar.",
          chat,
        ),
        mensaje(
          "m3",
          "INBOUND",
          "CONTACT",
          "Perfecto, lo reviso y te escribo.",
          chat,
        ),
      ];
      return { ok: true, valor: mensajes };
    },
    async contactos(_b, texto) {
      await espera();
      const buscado = texto.trim().toLowerCase();
      const cifras = /\p{L}/u.test(buscado) ? null : buscado.replace(/\D/g, "");
      // El demo solo ve los 4 ultimos digitos del telefono enmascarado.
      const coinciden = todas.filter((c) =>
        cifras
          ? (c.phone ?? "").replace(/\D/g, "").endsWith(cifras.slice(-4))
          : c.name.toLowerCase().includes(buscado),
      );
      return {
        ok: true,
        valor: {
          items: coinciden.slice(0, 20),
          hasMore: coinciden.length > 20,
        },
      };
    },
  };

  // El asistente de envio con respuestas inventadas: 1 de cada 6 no recibe, por motivos variados.
  const MOTIVOS = [
    "EXCLUSION_VIGENTE",
    "CONTACTADO_RECIENTEMENTE",
    "MARKETING_META",
  ];
  const campana: AccionesDeCampana = {
    async plantillas() {
      await espera();
      return {
        ok: true,
        valor: [
          {
            name: "novedades_del_plan",
            language: "es_CO",
            category: "MARKETING",
            body: "Hola {{1}}, tenemos novedades de tu plan {{2}}. Te cuento?",
            variables: 2,
          },
          {
            name: "recordatorio_de_cita",
            language: "es_CO",
            category: "UTILITY",
            body: "Hola {{1}}, te recordamos tu cita de manana.",
            variables: 1,
          },
        ],
      };
    },
    async preparar(_b, input) {
      await espera();
      const agregados = new Set(input.addedConversationIds);
      const destinatarios = [
        ...input.conversationIds,
        ...input.addedConversationIds,
      ].map((id, i) => {
        const chat = todas.find((c) => c.id === id);
        return {
          conversationId: id,
          name: chat?.name ?? id,
          phone: chat?.phone ?? null,
          reason: i % 6 === 5 ? MOTIVOS[i % MOTIVOS.length] : null,
          added: agregados.has(id),
        };
      });
      const omitidos: Record<string, number> = {};
      for (const d of destinatarios)
        if (d.reason) omitidos[d.reason] = (omitidos[d.reason] ?? 0) + 1;
      const elegibles = destinatarios.filter((d) => !d.reason).length;
      const nombre = destinatarios.find((d) => !d.reason)?.name ?? "cliente";
      const cuerpo =
        input.templateName === "novedades_del_plan"
          ? "Hola {{1}}, tenemos novedades de tu plan {{2}}. Te cuento?"
          : "Hola {{1}}, te recordamos tu cita de manana.";
      const vista = cuerpo
        .replace("{{1}}", nombre)
        .replace("{{2}}", input.variables[1]?.value ?? "");
      const comienza = input.startAt ?? new Date().toISOString();
      return {
        ok: true,
        valor: {
          ready: true,
          problems: [],
          warnings:
            input.templateName === "novedades_del_plan"
              ? [
                  "Es una plantilla de marketing: Meta la cobra por cada mensaje entregado y aplica sus topes de marketing por usuario.",
                ]
              : [],
          enabled: true,
          template: {
            name: input.templateName,
            language: input.language,
            category:
              input.templateName === "novedades_del_plan"
                ? "MARKETING"
                : "UTILITY",
            header: null,
            body: cuerpo,
            footer: "Responde SALIR si no quieres recibir mas mensajes",
            buttons: [
              {
                type: "QUICK_REPLY",
                text: "Me interesa",
                url: null,
                phoneNumber: null,
              },
            ],
            variables: input.variables.length,
            compatible: true,
            blockers: [],
          },
          preview: vista,
          channel: opciones.channels[0] ?? null,
          selected: destinatarios.length,
          outsideSegment: 0,
          added: agregados.size,
          addedUnavailable: 0,
          eligible: elegibles,
          skippedByReason: omitidos,
          recipients: destinatarios,
          settings: {
            schedule: AJUSTES_DEMO.schedule,
            messagesPerMinute: 30,
            contactGapDays: 3,
          },
          startsAt: comienza,
          endsAt: new Date(
            new Date(comienza).getTime() + Math.ceil(elegibles / 30) * 60000,
          ).toISOString(),
        },
      };
    },
    async confirmar() {
      await espera();
      return { ok: true, valor: { id: "demo-campana", created: true } };
    },
  };

  return (
    <Segmentacion
      businessId="demo"
      opciones={opciones}
      etiquetas={etiquetas}
      acciones={acciones}
      accionesDeCampana={campana}
    />
  );
}

function mensaje(
  id: string,
  direction: Message["direction"],
  authorType: Message["authorType"],
  content: string,
  chat: SegmentConversation | undefined,
): Message {
  return {
    id,
    direction,
    authorType,
    authorId: null,
    content,
    subject: null,
    transcript: null,
    attachment: null,
    internal: false,
    createdAt: chat?.lastInboundAt ?? new Date().toISOString(),
  };
}
