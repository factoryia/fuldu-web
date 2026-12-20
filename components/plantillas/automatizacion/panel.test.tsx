import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { MessageTemplate, TemplateAutomationConfig, TemplateAutomationState } from "@/types";

// Las acciones son de servidor: se prueba lo que la pantalla les manda y como
// pinta lo que vuelve, no el viaje al backend.
const encender = vi.fn();
const apagar = vi.fn();
vi.mock("@/lib/actions/automatizacion", () => ({
  encenderAction: (...a: unknown[]) => encender(...a),
  apagarAction: (...a: unknown[]) => apagar(...a),
  resolverExclusionAction: vi.fn(),
  revisarEnvioAction: vi.fn(),
  registrarExclusionAction: vi.fn(),
  verificarPlantillaAction: vi.fn(),
  confirmarPlantillaAction: vi.fn(),
  guardarConfiguracionAction: vi.fn(async () => ({})),
  guardarTextosAction: vi.fn(async () => ({})),
}));

const { PanelDeAutomatizacion } = await import("./panel");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

const config: TemplateAutomationConfig = {
  id: "a1",
  enabled: false,
  templateWabaId: "waba",
  templateName: "seguimiento_cp",
  templateLanguage: "es_CO",
  templateFingerprint: "f".repeat(64),
  templateConfirmedFingerprint: "f".repeat(64),
  templateConfirmedAt: "2026-10-13T10:00:00Z",
  templateConfirmed: true,
  bodyParam: "NONE",
  nameFallback: null,
  optOutButtonIndex: 1,
  firstSendAt: "19:30:00",
  followUpAt: "08:00:00",
  reservedTag: "t1",
  requiredTags: ["t2"],
  agentId: "g1",
  permissionQuestionVersionId: null,
  lastCheckAt: null,
  lastCheckNote: null,
  updatedAt: "2026-10-13T10:00:00Z",
};

function estado(extra: Partial<TemplateAutomationState> = {}): TemplateAutomationState {
  return {
    available: true,
    automation: config,
    permissionVersion: null,
    blockers: ["Los envios automaticos estan apagados en la plataforma."],
    platformSendsEnabled: false,
    pendingDecisions: ["D-20: base legal del permiso"],
    ...extra,
  };
}

function pintar(props: Partial<Parameters<typeof PanelDeAutomatizacion>[0]> = {}) {
  render(
    <PanelDeAutomatizacion
      businessId={NEGOCIO}
      estado={estado()}
      canManage
      plantillas={[]}
      etiquetas={[]}
      agentes={[]}
      {...props}
    />,
  );
}

/** La casilla de un paso (o la caja bloqueada), buscada por su titulo. */
function paso(titulo: string) {
  const h = screen
    .getAllByRole("heading", { hidden: true, level: 3 })
    .find((x) => x.textContent?.includes(titulo))!;
  return h.closest("button, div")!;
}

describe("PanelDeAutomatizacion", () => {
  beforeEach(() => {
    encender.mockReset();
    apagar.mockReset();
  });
  afterEach(cleanup);

  it("dice que esta apagada, por que no se puede encender y que decisiones faltan", () => {
    pintar();
    expect(screen.getByText("Apagado")).toBeTruthy();
    expect(screen.getByText("Envios desactivados en fuldu")).toBeTruthy();
    expect(screen.getByText("Los envios automaticos estan apagados en la plataforma.")).toBeTruthy();
    expect(screen.getByText("D-20: base legal del permiso")).toBeTruthy();
  });

  it("si encender falla, ensena los motivos que devuelve el backend", async () => {
    encender.mockResolvedValue({ blockers: ["Falta confirmar la plantilla."] });
    pintar();
    fireEvent.click(screen.getByRole("button", { name: "Encender" }));
    await waitFor(() => expect(screen.getByText("Falta confirmar la plantilla.")).toBeTruthy());
    expect(encender).toHaveBeenCalledWith(NEGOCIO);
  });

  it("quien no gestiona plantillas no ve el interruptor ni la configuracion", () => {
    pintar({ canManage: false });
    expect(screen.queryByRole("button", { name: "Encender" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Configuracion" })).toBeNull();
    expect(screen.getByText(/Solo las personas con permiso para gestionar plantillas/)).toBeTruthy();
  });

  it("cada paso dice su estado sin abrirlo, y los modales empiezan cerrados", () => {
    pintar();
    const uno = paso("Mensaje, horarios y a quien se envia");
    expect(uno.tagName).toBe("BUTTON");
    document.querySelectorAll("dialog").forEach((d) => expect(d.open).toBe(false));
    expect(uno.textContent).toContain("seguimiento_cp (es_CO): primer mensaje a las 19:30, segundo a las 08:00");
    expect(uno.textContent).toContain("Guardada");
    expect(paso("Confirmar el texto de la plantilla").textContent).toContain("Confirmada");
    expect(paso("Pregunta de permiso").textContent).toContain("Pendiente");
  });

  it("sin configuracion, el paso 1 dice Pendiente y los otros dos esperan a que se guarde", () => {
    pintar({ estado: estado({ automation: null }) });
    expect(paso("Mensaje, horarios y a quien se envia").textContent).toContain("Pendiente");
    for (const titulo of ["Confirmar el texto de la plantilla", "Pregunta de permiso"]) {
      const p = paso(titulo);
      expect(p.tagName).toBe("DIV");
      expect(p.textContent).toContain("Disponible cuando guardes el paso 1.");
    }
    // Sin configuracion no hay nada que encender: el backend tampoco dejaria.
    expect(screen.queryByRole("button", { name: "Encender" })).toBeNull();
  });

  it("si no llegaron las plantillas o las etiquetas lo dice, en vez de ensenar las listas vacias", () => {
    pintar({ plantillas: null, etiquetas: null });
    expect(screen.getByText(/No se pudieron cargar las plantillas de Meta y las etiquetas/)).toBeTruthy();
    expect(screen.queryByText(/No hay plantillas de marketing/)).toBeNull();
  });

  it("sin plantillas de marketing, dice donde crearlas", () => {
    pintar({ plantillas: [] });
    fireEvent.click(paso("Mensaje, horarios y a quien se envia"));
    expect(screen.getByText(/No hay plantillas de marketing para elegir/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Plantillas" }).getAttribute("href")).toBe("/plantillas");
  });

  it("el estado de una plantilla sin aprobar se dice en palabras, no con el codigo de Meta", () => {
    pintar({
      estado: estado({ automation: null }),
      plantillas: [{ name: "nueva", language: "es", category: "MARKETING", status: "PENDING" } as MessageTemplate],
    });
    fireEvent.click(paso("Mensaje, horarios y a quien se envia"));
    expect(screen.getByRole("option", { name: "nueva (es) - en revision en Meta" })).toBeTruthy();
  });
});
