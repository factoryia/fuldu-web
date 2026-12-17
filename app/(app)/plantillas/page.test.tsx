import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prerender } from "react-dom/static";

import { agentes, envios, estado, etiquetas, exclusiones, permisos, plantillas } from "@/app/dev/plantillas-demo/datos";
import type {
  Campaign,
  CampaignSchedule,
  CampaignSettings,
  SegmentationOptions,
  TemplateAutomationState,
} from "@/types";

/**
 * /plantillas entera, por URL: que pestanas salen, cual va marcada y que vista
 * se pinta con cada `?vista=`. Es la pagina de servidor de verdad (con sus
 * componentes async anidados, que resuelve `prerender`); lo que se sustituye es
 * el backend, la sesion y las acciones.
 *
 * El negocio es MvL. Que tenga el seguimiento automatico lo dice el backend con
 * `available` (su id en SKANDIA_BUSINESS_IDS); el agente es el que quedo
 * guardado en la automatizacion, elegido de la lista de agentes del negocio.
 */

/** El id de MvL, el mismo de V68 y de SemillaLocalDeMigraciones. */
const MVL = "c18f3ded-41e6-423f-b768-5267fc72b4e2";

const api = {
  getMetaAccount: vi.fn(),
  getTemplateAutomation: vi.fn(),
  listTemplates: vi.fn(),
  listTags: vi.fn(),
  listAgents: vi.fn(),
  listAutomationSends: vi.fn(),
  listAutomationPermissions: vi.fn(),
  listAutomationExclusions: vi.fn(),
  getSegmentationOptions: vi.fn(),
  getCampaignSettings: vi.fn(),
  listCampaigns: vi.fn(),
  getCampaign: vi.fn(),
  listCampaignRecipients: vi.fn(),
};
const acceso = { getAccess: vi.fn() };
const acciones = vi.hoisted(() => ({
  guardarConfiguracionAction: vi.fn(),
  verificarPlantillaAction: vi.fn(),
  confirmarPlantillaAction: vi.fn(),
  guardarTextosAction: vi.fn(),
  encenderAction: vi.fn(),
  apagarAction: vi.fn(),
  revisarEnvioAction: vi.fn(),
  registrarExclusionAction: vi.fn(),
  resolverExclusionAction: vi.fn(),
  buscarSegmentoAction: vi.fn(),
  cargarFilasAction: vi.fn(),
  ultimosMensajesAction: vi.fn(),
  ajustesDeCampanasAction: vi.fn(),
  guardarAjustesDeCampanasAction: vi.fn(),
  plantillasDeCampanaAction: vi.fn(),
  prepararCampanaAction: vi.fn(),
  confirmarCampanaAction: vi.fn(),
  campanaAction: vi.fn(),
  destinatariosDeCampanaAction: vi.fn(),
  cambiarCampanaAction: vi.fn(),
}));

vi.mock("@/lib/api", () => {
  class BackendError extends Error {
    constructor(
      public status: number,
      public code: string,
      message: string,
    ) {
      super(message);
    }
  }
  const llamar =
    (nombre: keyof typeof api) =>
    (...a: unknown[]) =>
      (api[nombre] as (...x: unknown[]) => unknown)(...a);
  return {
    BackendError,
    getMetaAccount: llamar("getMetaAccount"),
    getTemplateAutomation: llamar("getTemplateAutomation"),
    listTemplates: llamar("listTemplates"),
    listTags: llamar("listTags"),
    listAgents: llamar("listAgents"),
    listAutomationSends: llamar("listAutomationSends"),
    listAutomationPermissions: llamar("listAutomationPermissions"),
    listAutomationExclusions: llamar("listAutomationExclusions"),
    getSegmentationOptions: llamar("getSegmentationOptions"),
    getCampaignSettings: llamar("getCampaignSettings"),
    listCampaigns: llamar("listCampaigns"),
    getCampaign: llamar("getCampaign"),
    listCampaignRecipients: llamar("listCampaignRecipients"),
  };
});
vi.mock("@/lib/session", () => ({
  getUser: async () => ({ businessId: "c18f3ded-41e6-423f-b768-5267fc72b4e2", role: "BUSINESS_OWNER" }),
}));
vi.mock("@/lib/access", () => ({
  getAccess: (...a: unknown[]) => acceso.getAccess(...a),
  // GET_PLANTILLAS: aqui siempre se tiene; la pagina la exige antes de todo.
  requirePage: async () => {},
}));
vi.mock("@/lib/session-guard", () => ({ withValidSession: (fn: () => unknown) => fn() }));
vi.mock("@/lib/actions/templates", () => ({
  connectMetaAction: vi.fn(),
  disconnectMetaAction: vi.fn(),
  createTemplateAction: vi.fn(),
  deleteTemplateAction: vi.fn(),
}));
vi.mock("@/lib/actions/automatizacion", () => ({
  guardarConfiguracionAction: acciones.guardarConfiguracionAction,
  verificarPlantillaAction: acciones.verificarPlantillaAction,
  confirmarPlantillaAction: acciones.confirmarPlantillaAction,
  guardarTextosAction: acciones.guardarTextosAction,
  encenderAction: acciones.encenderAction,
  apagarAction: acciones.apagarAction,
  revisarEnvioAction: acciones.revisarEnvioAction,
  registrarExclusionAction: acciones.registrarExclusionAction,
  resolverExclusionAction: acciones.resolverExclusionAction,
}));
vi.mock("@/lib/actions/segmentacion", () => ({
  buscarSegmentoAction: acciones.buscarSegmentoAction,
  cargarFilasAction: acciones.cargarFilasAction,
  ultimosMensajesAction: acciones.ultimosMensajesAction,
  buscarContactosAction: vi.fn(),
}));
vi.mock("@/lib/actions/campanas-de-plantillas", () => ({
  ajustesDeCampanasAction: acciones.ajustesDeCampanasAction,
  guardarAjustesDeCampanasAction: acciones.guardarAjustesDeCampanasAction,
  plantillasDeCampanaAction: acciones.plantillasDeCampanaAction,
  prepararCampanaAction: acciones.prepararCampanaAction,
  confirmarCampanaAction: acciones.confirmarCampanaAction,
  campanaAction: acciones.campanaAction,
  destinatariosDeCampanaAction: acciones.destinatariosDeCampanaAction,
  cambiarCampanaAction: acciones.cambiarCampanaAction,
}));

const { default: TemplatesPage } = await import("./page");
const { BackendError } = await import("@/lib/api");

const OPCIONES: SegmentationOptions = {
  timeZone: "America/Bogota",
  maxResults: 2000,
  pageSize: 25,
  channels: [{ id: "ch-1", number: "+573212341289" }],
};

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

const AJUSTES: CampaignSettings = {
  schedule: LEY_2300,
  messagesPerMinute: 30,
  contactGapDays: 3,
  saved: false,
  updatedAt: null,
  platformSchedule: LEY_2300,
  limits: { minMessagesPerMinute: 1, maxMessagesPerMinute: 120, minContactGapDays: 1, maxContactGapDays: 90 },
  enabled: true,
};

const CAMPANA: Campaign = {
  id: "c0000000-0000-0000-0000-000000000001",
  status: "RUNNING",
  situation: "ENVIANDO",
  nextAt: null,
  number: "+573212341289",
  templateName: "novedades_del_plan",
  language: "es_CO",
  category: "MARKETING",
  body: "Hola {{1}}, tenemos novedades de tu plan",
  variables: [{ position: 1, source: "CONTACT_NAME", value: "cliente" }],
  segment: { from: "2026-10-01", to: "2026-10-21", tags: [{ id: "t1", name: "Crear patrimonio" }], match: "any", number: "+573212341289" },
  settings: { schedule: LEY_2300, messagesPerMinute: 30, contactGapDays: 3 },
  notBefore: "2026-10-22T15:00:00Z",
  recipientsTotal: 40,
  createdByName: "dueno@mvl.co",
  createdAt: "2026-10-22T15:00:00Z",
  startedAt: "2026-10-22T15:00:10Z",
  finishedAt: null,
  pauseReason: null,
  pauseDetail: null,
  pausedAt: null,
  throttledUntil: null,
  counts: { byStatus: { ACCEPTED: 25, PENDING: 12, SKIPPED: 3 }, skippedByReason: { EXCLUSION_VIGENTE: 3 }, byProviderStatus: { DELIVERED: 20 } },
};

/** Lo que contesta un backend que no tiene al negocio en SKANDIA_BUSINESS_IDS. */
const SIN_COTIZADOR: TemplateAutomationState = {
  available: false,
  automation: null,
  permissionVersion: null,
  blockers: [],
  platformSendsEnabled: false,
  pendingDecisions: [],
};

const DUENO = { role: "BUSINESS_OWNER", permissions: [] };
const ASESOR = { role: "AGENT", permissions: ["GET_PLANTILLAS"] };

beforeEach(() => {
  api.getMetaAccount.mockResolvedValue({ wabaId: "1234567890", phoneNumberId: "pn-1" });
  api.getTemplateAutomation.mockResolvedValue(estado(true));
  api.listTemplates.mockResolvedValue(plantillas);
  api.listTags.mockResolvedValue(etiquetas);
  api.listAgents.mockResolvedValue(agentes);
  api.listAutomationSends.mockResolvedValue(envios);
  api.listAutomationPermissions.mockResolvedValue(permisos);
  api.listAutomationExclusions.mockResolvedValue(exclusiones);
  api.getSegmentationOptions.mockResolvedValue(OPCIONES);
  api.getCampaignSettings.mockResolvedValue(AJUSTES);
  api.listCampaigns.mockResolvedValue([CAMPANA]);
  api.getCampaign.mockResolvedValue(CAMPANA);
  api.listCampaignRecipients.mockResolvedValue([]);
  acceso.getAccess.mockResolvedValue(DUENO);
});

afterEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = "";
});

/** Pinta /plantillas con ese `?vista=` (y `&campana=`) y deja el HTML en el documento. */
async function abrir(vista?: string | string[], campana?: string) {
  const params = { ...(vista === undefined ? {} : { vista }), ...(campana ? { campana } : {}) } as {
    vista?: string;
    campana?: string;
  };
  const pagina = await TemplatesPage({ searchParams: Promise.resolve(params) });
  const { prelude } = await prerender(pagina);
  document.body.innerHTML = await new Response(prelude).text();
}

function pestanas() {
  const nav = document.querySelector('nav[aria-label="Secciones de plantillas"]');
  return [...(nav?.querySelectorAll("a") ?? [])].map((a) => ({
    href: a.getAttribute("href"),
    nombre: a.querySelector(".sm\\:inline")?.textContent,
    activa: a.getAttribute("aria-current") === "page",
  }));
}

const hrefs = () => pestanas().map((p) => p.href);
const activa = () => pestanas().find((p) => p.activa)?.href;
const texto = () => document.body.textContent ?? "";
const enLaLista = () => texto().includes("Cuenta de WhatsApp Business") && texto().includes("seguimiento_cp");

const LAS_CINCO = [
  "/plantillas",
  "/plantillas?vista=seguimiento",
  "/plantillas?vista=historial",
  "/plantillas?vista=listas",
  "/plantillas?vista=segmentacion",
  "/plantillas?vista=envios",
];

describe("A. MvL con el seguimiento automatico de Crea Patrimonio", () => {
  it("sin parametro, la lista de plantillas de siempre, con las cinco pestanas", async () => {
    await abrir();

    expect(hrefs()).toEqual(LAS_CINCO);
    expect(pestanas().map((p) => p.nombre)).toEqual([
      "Plantillas",
      "Seguimiento automatico",
      "Historial de envios",
      "Listas de difusión",
      "Segmentar chats",
      "Envios segmentados",
    ]);
    expect(activa()).toBe("/plantillas");
    expect(enLaLista()).toBe(true);
    expect(api.getTemplateAutomation).toHaveBeenCalledWith(MVL);
  });

  it("?vista=seguimiento abre el panel con la configuracion y el agente guardado", async () => {
    await abrir("seguimiento");

    expect(hrefs()).toEqual(LAS_CINCO);
    expect(activa()).toBe("/plantillas?vista=seguimiento");
    expect(texto()).toContain("Seguimiento automatico de Crea Patrimonio");
    expect(texto()).toContain("Configuracion");
    expect(texto()).not.toContain("Cuenta de WhatsApp Business");
    // El agente sale de los agentes del negocio y va marcado el que se guardo.
    expect(api.listAgents).toHaveBeenCalledWith(MVL);
    const opcion = document.querySelector('select[name="agentId"] option[value="a1"]');
    expect(opcion?.textContent).toBe("Asesor Crea Patrimonio");
    expect(opcion?.hasAttribute("selected")).toBe(true);
    // Lo que falta para encender lo dice el backend, tal cual.
    expect(texto()).toContain("Falta confirmar la plantilla.");
    expect(texto()).not.toContain("no esta habilitado");
    expect(texto()).not.toContain("Falta el agente");
  });

  it("si el backend dice que falta el agente, se ensena; la pantalla no lo decide", async () => {
    api.getTemplateAutomation.mockResolvedValue({
      ...estado(true),
      blockers: ["Falta el agente que continua la conversacion."],
    });

    await abrir("seguimiento");

    expect(texto()).toContain("Seguimiento automatico de Crea Patrimonio");
    expect(texto()).toContain("Falta el agente que continua la conversacion.");
  });

  it("sin configuracion todavia, el paso 1 viene abierto para elegir plantilla, agente y etiquetas", async () => {
    api.getTemplateAutomation.mockResolvedValue(estado(false));

    await abrir("seguimiento");

    expect(texto()).toContain("Elige la plantilla, las horas de envio, el agente y las etiquetas.");
    expect(document.querySelector('select[name="agentId"] option[value="a1"]')).not.toBeNull();
  });
});

describe("B. Historial de envios", () => {
  it("?vista=historial abre el historial con sus tres listas, sin pedir la lista de Meta", async () => {
    await abrir("historial");

    expect(hrefs()).toEqual(LAS_CINCO);
    expect(activa()).toBe("/plantillas?vista=historial");
    expect(document.querySelector("#historial")?.textContent).toContain("Historial de envios");
    expect(texto()).toContain("Envios (36)");
    expect(texto()).toContain("Permisos (14)");
    expect(api.listAutomationSends).toHaveBeenCalledWith(MVL, 100);
    expect(api.listAutomationPermissions).toHaveBeenCalledWith(MVL, 100);
    expect(api.listAutomationExclusions).toHaveBeenCalledWith(MVL, 100);
    expect(api.listTemplates).not.toHaveBeenCalled();
    expect(api.getSegmentationOptions).not.toHaveBeenCalled();
  });

  it("un asesor sin MANAGE_TEMPLATES no lo tiene, ni escribiendo la URL", async () => {
    acceso.getAccess.mockResolvedValue(ASESOR);

    await abrir("historial");

    expect(hrefs()).toEqual(["/plantillas", "/plantillas?vista=seguimiento"]);
    expect(activa()).toBe("/plantillas");
    expect(enLaLista()).toBe(true);
    expect(api.listAutomationSends).not.toHaveBeenCalled();
  });
});

describe("C. Segmentacion de chats", () => {
  it("?vista=segmentacion abre los filtros, sin pedir la lista de Meta ni el historial", async () => {
    await abrir("segmentacion");

    expect(hrefs()).toEqual(LAS_CINCO);
    expect(activa()).toBe("/plantillas?vista=segmentacion");
    expect(document.querySelector("#segmentacion-titulo")?.textContent).toBe("Segmentar chats");
    expect(document.querySelector('form[aria-label="Filtros del segmento"]')).not.toBeNull();
    expect(texto()).toContain("Buscar chats");
    expect(api.getSegmentationOptions).toHaveBeenCalledWith(MVL);
    expect(api.listTemplates).not.toHaveBeenCalled();
    expect(api.listAutomationSends).not.toHaveBeenCalled();
    expect(api.listAgents).not.toHaveBeenCalled();
  });

  it("sin buscar ni elegir chats no ofrece enviar, programar ni lanzar nada", async () => {
    await abrir("segmentacion");

    const botones = [...document.querySelectorAll("button")].map((b) => b.textContent ?? "");
    expect(botones.filter((b) => /enviar|programar|campana|lanzar/i.test(b))).toEqual([]);
  });

  it("un asesor sin MANAGE_TEMPLATES no la tiene, ni escribiendo la URL", async () => {
    acceso.getAccess.mockResolvedValue(ASESOR);

    await abrir("segmentacion");

    expect(activa()).toBe("/plantillas");
    expect(api.getSegmentationOptions).not.toHaveBeenCalled();
  });
});

describe("E. Envios segmentados", () => {
  it("?vista=envios lista las campanas con su avance, sin el panel de horario ni pedir Meta o la segmentacion", async () => {
    await abrir("envios");

    expect(hrefs()).toEqual(LAS_CINCO);
    expect(activa()).toBe("/plantillas?vista=envios");
    expect(texto()).toContain("Envios segmentados");
    expect(texto()).toContain("novedades_del_plan");
    expect(texto()).toContain("25 enviados de 40");
    const enlaces = [...document.querySelectorAll("a")].map((x) => x.getAttribute("href"));
    expect(enlaces).toContain(`/plantillas?vista=envios&campana=${CAMPANA.id}`);
    // Envio unico: la configuracion de horario y ritmo no se ofrece.
    expect(document.querySelector("#ajustes")).toBeNull();
    expect(document.querySelector('form[aria-label="Horario y ritmo de las campanas"]')).toBeNull();
    expect(texto()).not.toContain("Horario y ritmo");
    expect(texto()).toContain("Envios unicos");
    // Los ajustes se siguen leyendo: dicen si el negocio esta habilitado.
    expect(api.getCampaignSettings).toHaveBeenCalledWith(MVL);
    expect(api.listCampaigns).toHaveBeenCalledWith(MVL, 30);
    expect(api.listTemplates).not.toHaveBeenCalled();
    expect(api.getSegmentationOptions).not.toHaveBeenCalled();
  });

  it("con &campana= abre esa campana con sus cifras y sus acciones", async () => {
    await abrir("envios", CAMPANA.id);

    expect(api.getCampaign).toHaveBeenCalledWith(MVL, CAMPANA.id);
    expect(document.querySelector("#campana-titulo")?.textContent).toContain("novedades_del_plan");
    expect(texto()).toContain("Enviando, 30 por minuto como mucho");
    expect(texto()).toContain("Pidio no recibir estos mensajes");
    const botones = [...document.querySelectorAll("button")].map((b) => b.textContent ?? "");
    expect(botones.some((b) => b.includes("Pausar"))).toBe(true);
    expect(botones.some((b) => b.includes("Cancelar"))).toBe(true);
    expect(api.listCampaigns).not.toHaveBeenCalled();
  });

  it("una campana que no existe (o de otro negocio) lo dice, sin romper la pagina", async () => {
    api.getCampaign.mockRejectedValue(new BackendError(404, "not_found", "Esa campana no existe"));

    await abrir("envios", "c0000000-0000-0000-0000-00000000dead");

    expect(texto()).toContain("Esa campana no existe");
    expect(activa()).toBe("/plantillas?vista=envios");
  });

  it("si la plataforma no las habilito para el negocio, se dice y se pueden mirar", async () => {
    api.getCampaignSettings.mockResolvedValue({ ...AJUSTES, enabled: false });

    await abrir("envios");

    expect(texto()).toContain("Las campanas no estan habilitadas para este negocio");
    expect(texto()).toContain("novedades_del_plan");
  });

  it("un asesor sin MANAGE_TEMPLATES no la tiene, ni escribiendo la URL", async () => {
    acceso.getAccess.mockResolvedValue(ASESOR);

    await abrir("envios", CAMPANA.id);

    expect(activa()).toBe("/plantillas");
    expect(api.getCampaignSettings).not.toHaveBeenCalled();
    expect(api.getCampaign).not.toHaveBeenCalled();
  });
});

describe("D. Navegacion entre las vistas", () => {
  it("cada URL carga sola su vista, como al recargar", async () => {
    for (const [vista, href] of [
      [undefined, "/plantillas"],
      ["seguimiento", "/plantillas?vista=seguimiento"],
      ["historial", "/plantillas?vista=historial"],
      ["segmentacion", "/plantillas?vista=segmentacion"],
      ["envios", "/plantillas?vista=envios"],
    ] as const) {
      vi.clearAllMocks();
      await abrir(vista);
      expect(activa()).toBe(href);
      expect(pestanas().filter((p) => p.activa)).toHaveLength(1);
    }
  });

  it("pasar por la segmentacion y los envios no cambia el seguimiento ni el historial, y nada guarda", async () => {
    await abrir("seguimiento");
    const seguimiento = document.body.innerHTML;
    await abrir("historial");
    const historial = document.body.innerHTML;

    await abrir("segmentacion");
    await abrir("envios");
    await abrir("seguimiento");
    expect(document.body.innerHTML).toBe(seguimiento);
    await abrir("historial");
    expect(document.body.innerHTML).toBe(historial);

    for (const accion of Object.values(acciones)) expect(accion).not.toHaveBeenCalled();
  });

  it("una vista desconocida, en otra caja o repetida cae en la lista", async () => {
    for (const vista of ["lo-que-sea", "SEGUIMIENTO", "", ["historial", "seguimiento"]]) {
      await abrir(vista);
      expect(activa()).toBe("/plantillas");
      expect(enLaLista()).toBe(true);
    }
  });
});

describe("Un negocio sin el seguimiento automatico (o un backend sin SKANDIA_BUSINESS_IDS)", () => {
  beforeEach(() => {
    api.getTemplateAutomation.mockResolvedValue(SIN_COTIZADOR);
  });

  it("no tiene seguimiento ni historial, como antes; la segmentacion se suma", async () => {
    await abrir();

    expect(hrefs()).toEqual([
      "/plantillas",
      "/plantillas?vista=listas",
      "/plantillas?vista=segmentacion",
      "/plantillas?vista=envios",
    ]);
    expect(enLaLista()).toBe(true);
  });

  it("?vista=seguimiento cae en la lista, como antes, sin ningun aviso inventado", async () => {
    await abrir("seguimiento");

    expect(activa()).toBe("/plantillas");
    expect(enLaLista()).toBe(true);
    expect(texto()).not.toContain("Seguimiento automatico de Crea Patrimonio");
    expect(texto()).not.toContain("no esta habilitado");
    expect(api.listAgents).not.toHaveBeenCalled();
  });

  it("?vista=historial cae en la lista y no pide el historial", async () => {
    await abrir("historial");

    expect(activa()).toBe("/plantillas");
    expect(enLaLista()).toBe(true);
    expect(api.listAutomationSends).not.toHaveBeenCalled();
    expect(api.listTemplates).toHaveBeenCalledTimes(1);
  });

  it("la segmentacion abre igual", async () => {
    await abrir("segmentacion");

    expect(activa()).toBe("/plantillas?vista=segmentacion");
    expect(document.querySelector("#segmentacion-titulo")).not.toBeNull();
  });

  it("sin MANAGE_TEMPLATES no hay pestanas: la pagina es la lista, como siempre", async () => {
    acceso.getAccess.mockResolvedValue(ASESOR);

    await abrir("seguimiento");

    expect(document.querySelector('nav[aria-label="Secciones de plantillas"]')).toBeNull();
    expect(enLaLista()).toBe(true);
  });
});

describe("Permisos y fallos del estado", () => {
  it("un asesor sin MANAGE_TEMPLATES ve el seguimiento, sin configurarlo", async () => {
    acceso.getAccess.mockResolvedValue(ASESOR);

    await abrir("seguimiento");

    expect(hrefs()).toEqual(["/plantillas", "/plantillas?vista=seguimiento"]);
    expect(activa()).toBe("/plantillas?vista=seguimiento");
    expect(texto()).toContain("Seguimiento automatico de Crea Patrimonio");
    expect(texto()).toContain("Solo las personas con permiso para gestionar plantillas");
    expect(api.listAgents).not.toHaveBeenCalled();
  });

  it("si el estado del seguimiento no se puede leer, se dice y no se ofrecen seguimiento ni historial", async () => {
    api.getTemplateAutomation.mockRejectedValue(new BackendError(403, "forbidden", "No tienes permiso para esta accion"));

    await abrir("seguimiento");

    expect(hrefs()).toEqual([
      "/plantillas",
      "/plantillas?vista=listas",
      "/plantillas?vista=segmentacion",
      "/plantillas?vista=envios",
    ]);
    expect(activa()).toBe("/plantillas");
    expect(texto()).toContain("No tienes permiso para esta accion");
  });
});
