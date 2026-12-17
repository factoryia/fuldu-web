"use client";

import {
  CabeceraDeEnvios,
  DetalleDeCampana,
  ListaDeCampanas,
  type AccionesDeEnvios,
} from "@/components/plantillas/campanas/envios";
import type {
  Campaign,
  CampaignRecipient,
  CampaignSchedule,
  CampaignSettings,
} from "@/types";

/**
 * Los envios segmentados con datos de prueba y acciones falsas en el
 * navegador: sin backend y sin servidor de acciones. Solo para mirar.
 */

const LEY_2300: CampaignSchedule = {
  days: [
    { day: "MONDAY", from: "07:00", to: "19:00" },
    { day: "TUESDAY", from: "07:00", to: "19:00" },
    { day: "WEDNESDAY", from: "07:00", to: "19:00" },
    { day: "THURSDAY", from: "07:00", to: "19:00" },
    { day: "FRIDAY", from: "07:00", to: "19:00" },
    { day: "SATURDAY", from: "08:00", to: "15:00" },
  ],
  skipHolidays: true,
  timeZone: "America/Bogota",
};

export const AJUSTES_DEMO: CampaignSettings = {
  schedule: LEY_2300,
  messagesPerMinute: 30,
  contactGapDays: 3,
  saved: false,
  updatedAt: null,
  platformSchedule: LEY_2300,
  limits: {
    minMessagesPerMinute: 1,
    maxMessagesPerMinute: 120,
    minContactGapDays: 1,
    maxContactGapDays: 90,
  },
  enabled: true,
};

function campana(extra: Partial<Campaign>): Campaign {
  return {
    id: "demo-campana",
    status: "RUNNING",
    situation: "ENVIANDO",
    nextAt: null,
    number: "+57 321 234 1289",
    templateName: "novedades_del_plan",
    language: "es_CO",
    category: "MARKETING",
    body: "Hola Laura, tenemos novedades de tu plan Crea Patrimonio. Te cuento?",
    variables: [
      { position: 1, source: "CONTACT_NAME", value: "cliente" },
      { position: 2, source: "FIXED", value: "Crea Patrimonio" },
    ],
    segment: {
      from: "2026-10-01",
      to: "2026-10-21",
      tags: [{ id: "t1", name: "Crear patrimonio" }],
      match: "any",
      number: "+57 321 234 1289",
    },
    settings: { schedule: LEY_2300, messagesPerMinute: 30, contactGapDays: 3 },
    notBefore: "2026-10-22T15:00:00Z",
    recipientsTotal: 48,
    createdByName: "mauricio@mvl.co",
    createdAt: "2026-10-22T15:00:00Z",
    startedAt: "2026-10-22T15:00:10Z",
    finishedAt: null,
    pauseReason: null,
    pauseDetail: null,
    pausedAt: null,
    throttledUntil: null,
    counts: {
      byStatus: {
        ACCEPTED: 30,
        PENDING: 12,
        REJECTED: 1,
        AMBIGUOUS: 1,
        SKIPPED: 4,
      },
      skippedByReason: {
        EXCLUSION_VIGENTE: 2,
        CONTACTADO_RECIENTEMENTE: 1,
        MARKETING_META: 1,
      },
      byProviderStatus: { DELIVERED: 22, READ: 9, FAILED: 1 },
    },
    ...extra,
  };
}

const CAMPANAS: Campaign[] = [
  campana({}),
  campana({
    id: "demo-2",
    status: "SCHEDULED",
    situation: "PROGRAMADA",
    nextAt: "2026-10-24T13:00:00Z",
    templateName: "recordatorio_de_cita",
    category: "UTILITY",
    startedAt: null,
    recipientsTotal: 12,
    counts: {
      byStatus: { PENDING: 11, SKIPPED: 1 },
      skippedByReason: { HILO_DEL_EQUIPO: 1 },
      byProviderStatus: {},
    },
  }),
  campana({
    id: "demo-3",
    status: "PAUSED",
    situation: "PAUSADA",
    pauseReason: "PLANTILLA_CAMBIO",
    pauseDetail: "La plantilla cambio en Meta desde que se confirmo la campana",
    templateName: "promo_octubre",
    recipientsTotal: 200,
    counts: {
      byStatus: { ACCEPTED: 80, PENDING: 115, SKIPPED: 5 },
      skippedByReason: { CONTACTADO_RECIENTEMENTE: 5 },
      byProviderStatus: { DELIVERED: 70 },
    },
  }),
];

const NOMBRES = [
  "Laura Gomez",
  "Andres Rios",
  "Camila Torres",
  "Julian Perez",
  "Valentina Diaz",
];
const ESTADOS: CampaignRecipient["status"][] = [
  "ACCEPTED",
  "ACCEPTED",
  "PENDING",
  "SKIPPED",
  "REJECTED",
];

const FILAS: CampaignRecipient[] = Array.from({ length: 12 }, (_, i) => {
  const status = ESTADOS[i % ESTADOS.length];
  return {
    id: `r-${i}`,
    conversationId: `c-${i}`,
    name: `${NOMBRES[i % NOMBRES.length]} ${i}`,
    phone: `+57 *** *** ${4000 + i}`,
    position: i + 1,
    status,
    reason:
      status === "SKIPPED"
        ? "EXCLUSION_VIGENTE"
        : status === "REJECTED"
          ? "NO_SE_PUEDE_ENTREGAR"
          : null,
    providerStatus:
      status === "ACCEPTED" ? (i % 2 ? "READ" : "DELIVERED") : null,
    errorCode: status === "REJECTED" ? "131026" : null,
    error: null,
    sentAt:
      status === "ACCEPTED" || status === "REJECTED"
        ? "2026-10-22T15:01:00Z"
        : null,
    finishedAt: null,
    nextAttemptAt: null,
  };
});

export function DemoDeEnvios({ campanaId }: { campanaId: string | null }) {
  const espera = () => new Promise((r) => setTimeout(r, 400));
  const acciones: AccionesDeEnvios = {
    async campana(_b, id) {
      await espera();
      return {
        ok: true,
        valor: CAMPANAS.find((c) => c.id === id) ?? CAMPANAS[0],
      };
    },
    async destinatarios(_b, _id, filtro) {
      await espera();
      return {
        ok: true,
        valor: filtro.status
          ? FILAS.filter((f) => f.status === filtro.status)
          : FILAS,
      };
    },
    async cambiar(_b, id, accion) {
      await espera();
      const c = CAMPANAS.find((x) => x.id === id) ?? CAMPANAS[0];
      return {
        ok: true,
        valor:
          accion === "pause"
            ? {
                ...c,
                status: "PAUSED",
                situation: "PAUSADA",
                pauseReason: "POR_UNA_PERSONA",
              }
            : accion === "resume"
              ? {
                  ...c,
                  status: "RUNNING",
                  situation: "ENVIANDO",
                  pauseReason: null,
                  pauseDetail: null,
                }
              : {
                  ...c,
                  status: "CANCELLED",
                  situation: "CANCELADA",
                  finishedAt: new Date().toISOString(),
                },
      };
    },
  };
  const elegida = campanaId
    ? (CAMPANAS.find((c) => c.id === campanaId) ?? CAMPANAS[0])
    : null;

  return (
    <div className="space-y-6">
      <CabeceraDeEnvios habilitado />
      {elegida ? (
        <DetalleDeCampana
          businessId="demo"
          inicial={elegida}
          destinatariosIniciales={FILAS}
          acciones={acciones}
        />
      ) : (
        <>
          {/* Como la pantalla real: sin el panel "Horario y ritmo" mientras las campanas sean de envio unico. */}
          <section className="space-y-3">
            <h3 className="text-sm font-medium">Campanas</h3>
            <ListaDeCampanas campanas={CAMPANAS} />
          </section>
        </>
      )}
    </div>
  );
}
