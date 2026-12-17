import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Access } from "@/lib/permissions";
import type {
  DailySummarySettings,
  DailySummarySourceOrder,
  DailySummarySources,
  Session,
} from "@/types";

/**
 * La seccion del resumen diario dentro de la pantalla del asistente.
 *
 * La reja de verdad es el backend (403 sin GET_ASISTENTE_AJUSTES); lo que se
 * comprueba aqui es que a quien no puede ni siquiera se le pide, que al que si
 * puede se le pinta lo suyo, y que si falla no se lleva por delante el resto
 * de la pantalla.
 */
let usuario: Session | null = null;
let acceso: Access = { role: null, permissions: [] };
const leerResumen = vi.fn();
const leerFuentes = vi.fn();
const leerOrden = vi.fn();
const leerUltimo = vi.fn();
const leerNumeros = vi.fn();
const leerPlantillas = vi.fn();
const leerNegocio = vi.fn();

vi.mock("@/lib/session", () => ({ getUser: async () => usuario }));
vi.mock("@/lib/access", () => ({ getAccess: async () => acceso, requirePage: async () => acceso }));
vi.mock("@/lib/session-guard", () => ({
  withValidSession: <T,>(consulta: () => Promise<T>) => consulta(),
}));
vi.mock("@/lib/api", () => {
  class BackendError extends Error {
    constructor(
      readonly status: number,
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  return {
    BackendError,
    getBusiness: (...args: unknown[]) => leerNegocio(...args),
    getDailySummary: (...args: unknown[]) => leerResumen(...args),
    getDailySummarySources: (...args: unknown[]) => leerFuentes(...args),
    getDailySummarySourceOrder: (...args: unknown[]) => leerOrden(...args),
    getDailySummaryLastExecution: (...args: unknown[]) => leerUltimo(...args),
    listAssistantChannels: (...args: unknown[]) => leerNumeros(...args),
    listTemplates: (...args: unknown[]) => leerPlantillas(...args),
    listAssistantTools: async () => [],
    getAssistantStyle: async () => ({ style: null }),
  };
});
// Las acciones de las secciones son de servidor: aqui no se llaman.
vi.mock("@/lib/actions/resumen-diario", () => ({
  saveDailySummaryAction: vi.fn(),
  saveDailySummarySourcesAction: vi.fn(),
  saveDailySummarySourceOrderAction: vi.fn(),
  saveDailySummaryTemplateAction: vi.fn(),
}));
vi.mock("@/lib/actions/aprendizaje-automatico", () => ({ saveVoiceLearningAction: vi.fn() }));
vi.mock("@/lib/actions/asistente-canales", () => ({
  autorizarNumero: vi.fn(),
  cambiarEstadoDelNumero: vi.fn(),
  quitarNumero: vi.fn(),
}));
vi.mock("@/lib/actions/asistente-herramientas", () => ({ cambiarHerramienta: vi.fn() }));
vi.mock("@/lib/actions/asistente-estilo", () => ({ guardarEstilo: vi.fn() }));

const { default: AjustesAsistentePage } = await import("./page");
const { BackendError } = await import("@/lib/api");

const RESUMEN: DailySummarySettings = {
  enabled: true,
  sendAt: "18:00",
  defaultSendAt: "18:00",
  timeZone: "America/Bogota",
  selectedAssistantChannelIds: ["c1"],
  templateAssistantChannelIds: [],
  eligibleChannels: [{ id: "c1", phone: "+573001111111", label: "Mauricio" }],
  suspendedRecipients: 0,
  outOfWindowTemplate: null,
  whatsappBusinessAccountId: null,
};

const FUENTES: DailySummarySources = {
  sources: [
    { key: "AGENDA", name: "Agenda", description: "Las citas del dia.", available: true, requiredModule: "AGENDA" },
    { key: "NOTES", name: "Notas internas", description: "Las notas que el equipo dejo en las conversaciones.", available: true, requiredModule: null },
    { key: "PQRS", name: "PQRS", description: "Las peticiones, quejas, reclamos y sugerencias registradas.", available: false, requiredModule: "PQRS" },
  ],
  selectedSources: ["AGENDA"],
};

const ORDEN: DailySummarySourceOrder = {
  orderedSources: [{ key: "AGENDA", name: "Agenda", priority: 1 }],
};

beforeEach(() => {
  leerResumen.mockResolvedValue(RESUMEN);
  leerFuentes.mockResolvedValue(FUENTES);
  leerOrden.mockResolvedValue(ORDEN);
  leerUltimo.mockResolvedValue({ lastExecution: null });
  leerNumeros.mockResolvedValue([]);
  leerPlantillas.mockResolvedValue([]);
  leerNegocio.mockResolvedValue({ modules: [] });
});

afterEach(() => {
  cleanup();
  leerResumen.mockReset();
  leerFuentes.mockReset();
  leerOrden.mockReset();
  leerUltimo.mockReset();
  leerNumeros.mockReset();
  leerPlantillas.mockReset();
  usuario = null;
  acceso = { role: null, permissions: [] };
});

function sesion(role: Session["role"], businessId: string | null): Session {
  return { userId: "u1", email: "quien@a.com", name: "Quien", role, businessId };
}

function dueno() {
  usuario = sesion("BUSINESS_OWNER", "negocio-1");
  acceso = { role: "BUSINESS_OWNER", permissions: [] };
}

async function pintar() {
  render(await AjustesAsistentePage());
}

describe("el resumen diario en la pantalla del asistente", () => {
  it("el dueno ve el de su negocio, con sus numeros para elegir", async () => {
    dueno();

    await pintar();

    expect(leerResumen).toHaveBeenCalledWith("negocio-1");
    expect(screen.getByRole("heading", { name: "Resumen diario" })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /Activar resumen diario/ })).toBeTruthy();
    expect((screen.getByRole("checkbox", { name: /Mauricio/ }) as HTMLInputElement).checked).toBe(true);
  });

  it("y la informacion que puede usar: solo las disponibles, con las elegidas marcadas", async () => {
    dueno();

    await pintar();

    expect(leerFuentes).toHaveBeenCalledWith("negocio-1");
    expect(screen.getByRole("heading", { name: "Informacion incluida" })).toBeTruthy();
    expect((screen.getByRole("checkbox", { name: /Agenda/ }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole("checkbox", { name: /Notas internas/ }) as HTMLInputElement).checked).toBe(false);
    expect(screen.queryByRole("checkbox", { name: /PQRS/ })).toBeNull();
  });

  it("y la prioridad de la informacion: las elegidas en su orden, debajo de las fuentes", async () => {
    dueno();
    leerOrden.mockResolvedValue({
      orderedSources: [
        { key: "NOTES", name: "Notas internas", priority: 1 },
        { key: "AGENDA", name: "Agenda", priority: 2 },
      ],
    });

    await pintar();

    expect(leerOrden).toHaveBeenCalledWith("negocio-1");
    const lista = screen.getByRole("list", { name: "Orden del resumen" });
    expect(Array.from(lista.querySelectorAll("li")).map((li) => li.textContent)).toEqual([
      "1Notas internas",
      "2Agenda",
    ]);
    const fuentes = screen.getByRole("heading", { name: "Informacion incluida" });
    const prioridad = screen.getByRole("heading", { name: "Prioridad de informacion" });
    expect(
      fuentes.compareDocumentPosition(prioridad) & Node.DOCUMENT_POSITION_FOLLOWING,
      "va despues de elegir las fuentes",
    ).toBeTruthy();
  });

  it("el resumen tiene tres partes, en este orden: hora y destinatarios, informacion y prioridad", async () => {
    dueno();

    await pintar();

    const partes = ["Hora y destinatarios", "Informacion incluida", "Prioridad de informacion"];
    const titulos = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent ?? "")
      .filter((t) => partes.includes(t));
    expect(titulos).toEqual(partes);
  });

  it("la plantilla del negocio va despues de los destinatarios, leida de su cuenta en Meta", async () => {
    dueno();
    leerResumen.mockResolvedValue({
      ...RESUMEN,
      whatsappBusinessAccountId: "1029384756",
      outOfWindowTemplate: { name: "resumen_diario", language: "es_CO", wabaId: "1029384756", fromConnectedAccount: true },
    });
    leerPlantillas.mockResolvedValue([
      {
        id: "t1", name: "resumen_diario", category: "UTILITY", status: "APPROVED", usable: true,
        language: "es_CO", body: "Hola Mauricio", examples: [], preview: "Hola Mauricio", parameters: 0,
      },
    ]);

    await pintar();

    expect(leerPlantillas).toHaveBeenCalledWith("negocio-1");
    const destinatarios = screen.getByRole("heading", { name: "Hora y destinatarios" });
    const plantilla = screen.getByRole("heading", { name: "Plantilla fuera de la ventana de 24 horas" });
    expect(
      destinatarios.compareDocumentPosition(plantilla) & Node.DOCUMENT_POSITION_FOLLOWING,
      "va despues de elegir a quien",
    ).toBeTruthy();
    expect(screen.getByText("Aprobada")).toBeTruthy();
  });

  it("sin cuenta de WhatsApp Business no se le piden plantillas a Meta, y dice donde conectarla", async () => {
    dueno();

    await pintar();

    expect(leerPlantillas).not.toHaveBeenCalled();
    expect(screen.getByText(/conecta la cuenta de WhatsApp Business del negocio/)).toBeTruthy();
  });

  it("si Meta no contesta, la seccion de la plantilla lo dice y lo demas sigue", async () => {
    dueno();
    leerResumen.mockResolvedValue({ ...RESUMEN, whatsappBusinessAccountId: "1029384756" });
    leerPlantillas.mockRejectedValue(new BackendError(502, "provider_error", "No se pudo listar las plantillas en Meta"));

    await pintar();

    expect(screen.getByText(/No se pudieron leer las plantillas de tu cuenta: 502/)).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /Activar resumen diario/ })).toBeTruthy();
  });

  it("avisa una vez, para toda la seccion, de la regla de las 24 horas de WhatsApp", async () => {
    dueno();

    await pintar();

    expect(screen.getAllByText(/WhatsApp\s+solo deja enviarselo a quien le haya escrito/)).toHaveLength(1);
    expect(screen.queryByText(/todavia no esta activo/)).toBeNull();
  });

  it("cuenta como le fue al ultimo resumen del negocio", async () => {
    dueno();
    leerUltimo.mockResolvedValue({
      lastExecution: {
        executionDate: "2026-10-01",
        status: "FAILED",
        attempts: 1,
        maxAttempts: 3,
        recipientsTotal: 2,
        recipientsSent: 1,
        lastError: "1 de 2 lo recibieron.",
        generatedAt: "2026-10-01T23:00:30Z",
        sentAt: null,
        updatedAt: "2026-10-01T23:01:00Z",
      },
    });

    await pintar();

    expect(leerUltimo).toHaveBeenCalledWith("negocio-1");
    expect(screen.getByText("Ultimo resumen")).toBeTruthy();
    expect(screen.getByText("Con errores")).toBeTruthy();
    expect(screen.getByText("1 de 2 lo recibieron.")).toBeTruthy();
  });

  it("sin ningun resumen todavia lo dice", async () => {
    dueno();

    await pintar();

    expect(screen.getByText("Todavia no se ha enviado ningun resumen.")).toBeTruthy();
  });

  it("si no se puede leer el ultimo resumen, lo dice y la configuracion sigue", async () => {
    dueno();
    leerUltimo.mockRejectedValue(new BackendError(500, "internal_error", "Error interno. Referencia: QWE123"));

    await pintar();

    expect(
      screen.getByText(/No se pudo cargar el ultimo resumen: 500 Error interno\. Referencia: QWE123/),
    ).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /Activar resumen diario/ })).toBeTruthy();
  });

  it("un asesor sin permiso de ajustes no lo ve, y no se le pide nada al backend", async () => {
    usuario = sesion("AGENT", "negocio-1");
    acceso = { role: "AGENT", permissions: ["GET_ASISTENTE_CANALES", "PUT_ASISTENTE_CANALES"] };

    await pintar();

    expect(screen.getByText("Solo quien configura el negocio elige el resumen diario.")).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: /Activar resumen diario/ })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Informacion incluida" })).toBeNull();
    expect(leerResumen).not.toHaveBeenCalled();
    expect(leerFuentes).not.toHaveBeenCalled();
    expect(leerOrden).not.toHaveBeenCalled();
    expect(leerUltimo).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", { name: "Prioridad de informacion" })).toBeNull();
    expect(leerNumeros, "el resto de la pantalla sigue igual").toHaveBeenCalledWith("negocio-1");
  });

  it("un asesor con el permiso de ajustes si lo ve", async () => {
    usuario = sesion("AGENT", "negocio-1");
    acceso = { role: "AGENT", permissions: ["GET_ASISTENTE_AJUSTES", "PUT_ASISTENTE_AJUSTES"] };

    await pintar();

    expect(screen.getByRole("checkbox", { name: /Activar resumen diario/ })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Informacion incluida" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Prioridad de informacion" })).toBeTruthy();
    expect(leerOrden).toHaveBeenCalledWith("negocio-1");
  });

  it("si no se puede leer el resumen, lo dice con el motivo y el resto de la pantalla sigue", async () => {
    dueno();
    leerResumen.mockRejectedValue(
      new BackendError(500, "internal_error", "Error interno. Referencia: ABC123"),
    );

    await pintar();

    expect(
      screen.getByText(/No se pudo cargar el resumen diario: 500 Error interno\. Referencia: ABC123/),
    ).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: /Activar resumen diario/ })).toBeNull();
    expect(screen.getByRole("heading", { name: "Informacion incluida" }), "las fuentes siguen").toBeTruthy();
    expect(screen.getByText("Ningun numero autorizado"), "los numeros siguen ahi").toBeTruthy();
  });

  it("si no se pueden leer las fuentes, lo dice y la hora y los destinatarios siguen", async () => {
    dueno();
    leerFuentes.mockRejectedValue(new BackendError(404, "http_404", "No encontrado"));

    await pintar();

    expect(
      screen.getByText(/No se pudo cargar la informacion del resumen: 404 No encontrado/),
    ).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /Activar resumen diario/ })).toBeTruthy();
  });

  it("si no se puede leer el orden, lo dice y las fuentes, la hora y los destinatarios siguen", async () => {
    dueno();
    leerOrden.mockRejectedValue(
      new BackendError(500, "internal_error", "Error interno. Referencia: XYZ789"),
    );

    await pintar();

    expect(
      screen.getByText(/No se pudo cargar el orden del resumen: 500 Error interno\. Referencia: XYZ789/),
    ).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Prioridad de informacion" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Informacion incluida" })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: /Activar resumen diario/ })).toBeTruthy();
  });

  it("sin negocio en la sesion no se pide nada", async () => {
    usuario = sesion("SUPER_ADMIN", null);
    acceso = { role: "SUPER_ADMIN", permissions: [] };

    await pintar();

    expect(screen.getByText("Sin negocio asignado")).toBeTruthy();
    expect(leerResumen).not.toHaveBeenCalled();
    expect(leerFuentes).not.toHaveBeenCalled();
    expect(leerOrden).not.toHaveBeenCalled();
  });
});
