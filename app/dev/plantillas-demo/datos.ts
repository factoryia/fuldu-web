import type {
  AiAgent,
  AutomationSendRow,
  ContactExclusionRow,
  ContactPermissionRow,
  MessageTemplate,
  Tag,
  TemplateAutomationState,
} from "@/types";

/** Datos de prueba de /plantillas, con la forma de un negocio con el cotizador. */

const cuerpos = [
  "Hola {{1}}, gracias por simular tu plan con Crea Patrimonio. Si quieres, un asesor te explica el resultado por aqui mismo.",
  "Tu cita con el asesor quedo para manana. Si necesitas moverla, responde a este mensaje.",
  "Recordatorio: tu documento esta listo para firmar.",
  "Hola, tenemos una novedad sobre tu solicitud. Escribenos cuando puedas.",
];

export const plantillas: MessageTemplate[] = Array.from(
  { length: 9 },
  (_, i) => ({
    id: `t${i}`,
    name: [
      "seguimiento_cp",
      "cita_confirmada",
      "documento_listo",
      "novedad_solicitud",
      "bienvenida",
      "promo_octubre",
      "recordatorio_pago",
      "encuesta",
      "reactivacion",
    ][i],
    category: i % 3 === 0 ? "MARKETING" : "UTILITY",
    status: i === 5 ? "PENDING" : i === 7 ? "REJECTED" : "APPROVED",
    usable: i !== 5 && i !== 7,
    language: "es_CO",
    body: cuerpos[i % cuerpos.length],
    examples: i === 0 ? ["Laura"] : [],
    preview: cuerpos[i % cuerpos.length].replace("{{1}}", "Laura"),
    parameters: i === 0 ? 1 : 0,
  }),
);

export const etiquetas: Tag[] = [
  { id: "g1", name: "Simulacion completa", color: "#2563eb" },
  { id: "g2", name: "Interesado", color: "#16a34a" },
  { id: "g3", name: "Seguimiento", color: "#ea580c" },
];

export const agentes = [
  { id: "a1", name: "Asesor Crea Patrimonio" },
] as AiAgent[];

export function estado(configurado: boolean): TemplateAutomationState {
  return {
    available: true,
    automation: configurado
      ? {
          id: "c1",
          enabled: false,
          templateWabaId: "1234567890",
          templateName: "seguimiento_cp",
          templateLanguage: "es_CO",
          templateFingerprint: "f".repeat(64),
          templateConfirmedFingerprint: null,
          templateConfirmedAt: null,
          templateConfirmed: false,
          bodyParam: "CONTACT_NAME",
          nameFallback: "cliente",
          optOutButtonIndex: 1,
          firstSendAt: "19:30:00",
          followUpAt: "08:00:00",
          reservedTag: "g1",
          requiredTags: ["g2"],
          agentId: "a1",
          permissionQuestionVersionId: "v1",
          lastCheckAt: null,
          lastCheckNote: null,
          updatedAt: "2026-10-20T10:00:00Z",
        }
      : null,
    permissionVersion: configurado
      ? {
          id: "v1",
          questionText:
            "Podemos escribirte por WhatsApp para el seguimiento de tu simulacion?",
          yesLabel: "Si, acepto",
          noLabel: "No, gracias",
          ackYes: "Gracias, te escribiremos.",
          ackNo: "Entendido, no te escribiremos.",
          optOutAck: "Listo, no volveras a recibir estos mensajes.",
          validityDays: 365,
          askExpiryDays: 7,
          contentSha256: "a3f9c2e1b7d4" + "0".repeat(52),
          approvedBy: "u1",
          approvedAt: "2026-10-18T10:00:00Z",
          legalReference: "Acta 12 de 2026",
        }
      : null,
    blockers: configurado
      ? [
          "Los envios automaticos estan apagados en la plataforma.",
          "Falta confirmar la plantilla.",
        ]
      : ["Falta la configuracion."],
    platformSendsEnabled: false,
    pendingDecisions: [
      "D-20: base legal del permiso",
      "D-21: textos aprobados por cumplimiento",
    ],
  };
}

const estados = [
  "ACCEPTED",
  "ACCEPTED",
  "SKIPPED",
  "REVIEW",
  "ACCEPTED",
  "REJECTED",
  "AMBIGUOUS",
  "SKIPPED",
];
const motivos: (string | null)[] = [
  null,
  null,
  "RESPONDIO",
  "CITA_HISTORICA_SIN_CERRAR",
  null,
  null,
  null,
  "SIN_PERMISO_DE_CONTACTO",
];

export const envios: AutomationSendRow[] = Array.from(
  { length: 36 },
  (_, i) => ({
    id: `s${i}`,
    conversationId: `c${i}`,
    contactRef: `57300${String(1000000 + i * 7919).slice(0, 7)}`,
    stage: i % 2 === 0 ? 1 : 2,
    status: estados[i % estados.length],
    windowDate: "2026-10-20",
    scheduledFor: "2026-10-21T00:30:00Z",
    templateName: "seguimiento_cp",
    preview: "Hola",
    sendingStartedAt: null,
    finishedAt: null,
    providerResult: null,
    providerHttp: null,
    providerStatus:
      estados[i % estados.length] === "ACCEPTED"
        ? "delivered"
        : estados[i % estados.length] === "REJECTED"
          ? "failed"
          : null,
    providerStatusAt: null,
    providerErrorCode:
      estados[i % estados.length] === "REJECTED" ? "131049" : null,
    providerError: null,
    messageSaved: null,
    reason: motivos[i % motivos.length],
    detail:
      motivos[i % motivos.length] === "CITA_HISTORICA_SIN_CERRAR"
        ? "Cita del 2026-10-05 sin estado final."
        : null,
    exclusionId: null,
    appointmentCategory: null,
    appointmentStartsAt: null,
    appointmentStatus: null,
    repliedAt: null,
    reviewedAt: i === 11 ? "2026-10-20T12:00:00Z" : null,
    reviewNote: i === 11 ? "Llamamos: no hubo reunion" : null,
    updatedAt: new Date(Date.UTC(2026, 9, 20, 23, 59 - i)).toISOString(),
  }),
);

export const permisos: ContactPermissionRow[] = Array.from(
  { length: 14 },
  (_, i) => ({
    id: `p${i}`,
    contactRef: `57310${String(2000000 + i * 4111).slice(0, 7)}`,
    scope: "AUTOMATION",
    status: ["GRANTED", "ASKED", "DECLINED", "EXPIRED"][i % 4],
    questionVersionId: "v1",
    askedAt: "2026-10-19T20:00:00Z",
    askExpiresAt: "2026-10-26T20:00:00Z",
    providerResult: null,
    providerStatus: null,
    answeredAt: i % 4 === 0 || i % 4 === 2 ? "2026-10-19T20:05:00Z" : null,
    answeredProviderTs: null,
    validUntil: i % 4 === 0 ? "2027-10-19T20:05:00Z" : null,
    revokedAt: null,
    revokedSource: null,
    cancelledAt: null,
    cancelSource: null,
    reason: null,
    updatedAt: "2026-10-19T20:05:00Z",
  }),
);

export const exclusiones: ContactExclusionRow[] = [
  {
    id: "x1",
    contactRef: "573001112233",
    scope: "AUTOMATED",
    status: "SUSPECTED",
    source: "CONTACT_TEXT",
    conversationId: "c1",
    evidence: "no me escriban, mejor llamenme",
    createdAt: "2026-10-20T20:00:00Z",
    resolvedAt: null,
    resolutionNote: null,
    revokedAt: null,
    revokeReason: null,
    ackStatus: "NOT_APPLICABLE",
    ackSentAt: null,
  },
  {
    id: "x2",
    contactRef: "573004445566",
    scope: "ALL_WHATSAPP",
    status: "CONFIRMED",
    source: "CONTACT_BUTTON",
    conversationId: "c2",
    evidence: "Pulso el boton de baja",
    createdAt: "2026-10-18T20:00:00Z",
    resolvedAt: "2026-10-18T20:00:00Z",
    resolutionNote: null,
    revokedAt: null,
    revokeReason: null,
    ackStatus: "SENT",
    ackSentAt: "2026-10-18T20:00:05Z",
  },
];
