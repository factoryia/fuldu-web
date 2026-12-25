import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { AgentDataField, AgentFollowUps, AiAgent, AutoCloseSettings } from "@/types";

// Las acciones son de servidor: aqui se prueba la pantalla, no el viaje al backend.
const guardar = vi.fn();
vi.mock("@/lib/actions/agent-follow-ups", () => ({
  saveAgentFollowUpsAction: (...a: unknown[]) => guardar(...a),
}));
vi.mock("@/lib/actions/agent-data-fields", () => ({
  addAgentDataFieldAction: vi.fn(),
  addSuggestedDataFieldsAction: vi.fn(),
  updateAgentDataFieldAction: vi.fn(),
  orderAgentDataFieldsAction: vi.fn(),
  removeAgentDataFieldAction: vi.fn(),
}));
// La tarjeta abre tambien las herramientas del agente (fase 4).
vi.mock("@/lib/actions/herramientas-del-agente", () => ({
  herramientasDelAgenteAction: vi.fn(),
  cambiarHerramientasDelAgenteAction: vi.fn(),
}));
vi.mock("@/lib/actions/agents", () => ({
  saveAgentAction: vi.fn(),
  toggleAgentAction: vi.fn(),
  setAgentReceptionAction: vi.fn(),
  deleteAgentAction: vi.fn(),
  previewAgentAction: vi.fn(),
}));

const { AgentFollowUpsDialog, resumenDelSeguimiento } = await import("./agent-follow-ups-dialog");
const { AgentCard } = await import("./agent-card");

beforeAll(() => {
  // jsdom no implementa <dialog>.showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

afterEach(() => {
  cleanup();
  guardar.mockReset();
  vi.restoreAllMocks();
});

const NEGOCIO = "b1";

function agente(parcial: Partial<AiAgent> & { id: string; name: string }): AiAgent {
  return {
    role: "",
    instructions: "",
    tone: "CERCANO",
    topics: "",
    autoReply: true,
    enabled: true,
    reception: false,
    createdAt: "2026-10-01T00:00:00Z",
    channel: null,
    ...parcial,
  };
}

function seguimientos(parcial: Partial<AgentFollowUps> & { agentId: string }): AgentFollowUps {
  return {
    followUp: "INHERIT",
    followUpMessage: null,
    farewell: "INHERIT",
    farewellMessage: null,
    updatedAt: null,
    maxBytes: null,
    nameBytes: 40,
    completeMessage: null,
    ...parcial,
  };
}

function dato(parcial: Partial<AgentDataField> & { key: string }): AgentDataField {
  return {
    fieldId: `f-${parcial.key}`,
    label: `Nombre de ${parcial.key}`,
    instructions: null,
    required: true,
    position: 0,
    enabled: true,
    sharedWith: [],
    conversationsWithValues: 0,
    validatedBy: null,
    followUpMessage: null,
    clarificationMessage: null,
    ...parcial,
  };
}

const GENERAL: AutoCloseSettings = {
  botPauseMinutes: 30,
  enabled: true,
  archiveAutomatically: true,
  followUpMinutes: 60,
  closeMinutes: 1440,
  followUpMessage: null,
  farewellMessage: null,
  defaultFollowUpMessage: "Hola, sigues ahi?",
  defaultFarewellMessage: "Cerramos esta conversacion.",
};

const VENTAS = agente({ id: "a1", name: "Ventas" });
const SOPORTE = agente({ id: "a2", name: "Soporte" });
const DE_VENTAS = seguimientos({ agentId: "a1", followUp: "ON", followUpMessage: "Seguimos con tu compra?" });
const DE_SOPORTE = seguimientos({ agentId: "a2", farewell: "OFF", farewellMessage: "Adios desde soporte" });

function pintar({
  agent = VENTAS,
  followUps = DE_VENTAS as AgentFollowUps | null,
  dataFields = [dato({ key: "edad" })] as AgentDataField[] | null,
  onClose = vi.fn(),
} = {}) {
  render(
    <AgentFollowUpsDialog
      businessId={NEGOCIO}
      agent={agent}
      followUps={followUps}
      autoClose={GENERAL}
      canEdit
      dataFields={dataFields}
      dataCatalog={[]}
      dataSuggestions={[]}
      onClose={onClose}
    />,
  );
  return onClose;
}

const textoDelSeguimiento = () =>
  screen.getByLabelText("Mensaje de seguimiento: texto") as HTMLTextAreaElement;
const textoDeLaDespedida = () =>
  screen.getByLabelText("Mensaje de despedida: texto") as HTMLTextAreaElement;
const cerrarConLaX = () => fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));

describe("el modal del seguimiento", () => {
  it("dice de que agente es y carga lo guardado de ese agente", () => {
    pintar();
    expect(screen.getByRole("heading", { name: "Seguimiento personalizado: Ventas" })).toBeTruthy();
    expect(textoDelSeguimiento().value).toBe("Seguimos con tu compra?");
  });

  it("abrir el de otro agente no arrastra lo del anterior", () => {
    pintar();
    cerrarConLaX();
    cleanup();
    pintar({ agent: SOPORTE, followUps: DE_SOPORTE, dataFields: [] });
    expect(screen.getByRole("heading", { name: "Seguimiento personalizado: Soporte" })).toBeTruthy();
    expect(textoDelSeguimiento().value).toBe("");
    expect(textoDeLaDespedida().value).toBe("Adios desde soporte");
  });

  it("separa mensajes y datos en pestanas sin perder lo escrito al cambiar", () => {
    pintar();
    const [mensajes, datos] = screen.getAllByRole("tabpanel", { hidden: true });
    expect(mensajes.hidden).toBe(false);
    expect(datos.hidden).toBe(true);

    fireEvent.change(textoDelSeguimiento(), { target: { value: "Texto a medias" } });
    fireEvent.click(screen.getByRole("tab", { name: /Datos a recopilar \(1\)/ }));
    expect(mensajes.hidden).toBe(true);
    expect(within(datos).getByText("Datos que debe recopilar")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: /Mensajes/ }));
    expect(textoDelSeguimiento().value).toBe("Texto a medias");
  });

  it("sin cambios cierra sin preguntar", () => {
    const confirmar = vi.spyOn(window, "confirm");
    const onClose = pintar();
    cerrarConLaX();
    expect(confirmar).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("con cambios sin guardar pregunta antes de cerrar, tambien con Escape", async () => {
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(false);
    const onClose = pintar();
    fireEvent.change(textoDelSeguimiento(), { target: { value: "Otro texto" } });
    expect(screen.getByText("Hay cambios sin guardar.")).toBeTruthy();

    cerrarConLaX();
    fireEvent.keyDown(textoDelSeguimiento(), { key: "Escape" });
    expect(confirmar).toHaveBeenCalledTimes(2);
    await Promise.resolve();
    expect(onClose).not.toHaveBeenCalled();
    expect(textoDelSeguimiento().value).toBe("Otro texto");

    confirmar.mockReturnValue(true);
    cerrarConLaX();
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it("volver al texto guardado ya no cuenta como cambio", () => {
    const confirmar = vi.spyOn(window, "confirm");
    const onClose = pintar();
    fireEvent.change(textoDelSeguimiento(), { target: { value: "Otro texto" } });
    fireEvent.change(textoDelSeguimiento(), { target: { value: "Seguimos con tu compra? " } });
    cerrarConLaX();
    expect(confirmar).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("despues de guardar cierra sin preguntar", async () => {
    const confirmar = vi.spyOn(window, "confirm");
    guardar.mockResolvedValue({
      savedAt: 1,
      followUps: { ...DE_VENTAS, followUpMessage: "Nuevo texto" },
    });
    const onClose = pintar();
    fireEvent.change(textoDelSeguimiento(), { target: { value: "Nuevo texto" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar seguimientos" }));
    await waitFor(() => expect(screen.getByText("Guardado.")).toBeTruthy());
    // El asterisco de «Mensajes *» se quita un instante despues de «Guardado.»: con la
    // maquina cargada, cerrar antes preguntaba por cambios que ya se guardaron.
    await waitFor(() => expect(screen.getByRole("tab", { name: "Mensajes" })).toBeTruthy());

    cerrarConLaX();
    expect(confirmar).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("un dato a medio agregar tambien cuenta como cambio sin guardar", () => {
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(false);
    const onClose = pintar();
    fireEvent.click(screen.getByRole("tab", { name: /Datos a recopilar/ }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar dato" }));
    fireEvent.change(screen.getByLabelText("Clave"), { target: { value: "ciudad" } });

    cerrarConLaX();
    expect(confirmar).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("el resumen en la tarjeta", () => {
  it("dice los dos modos y cuantos datos recopila", () => {
    expect(
      resumenDelSeguimiento(DE_VENTAS, [
        dato({ key: "edad" }),
        dato({ key: "plazo", required: false }),
        dato({ key: "viejo", enabled: false }),
      ]),
    ).toBe("Seguimiento activado · despedida como el negocio · 2 datos que recopilar (1 obligatorio)");
    expect(resumenDelSeguimiento(DE_SOPORTE, [])).toBe(
      "Seguimiento como el negocio · despedida desactivada · sin datos que recopilar",
    );
  });

  it("no inventa un estado si no se pudo cargar", () => {
    expect(resumenDelSeguimiento(null, [])).toBeNull();
    expect(resumenDelSeguimiento(DE_VENTAS, null)).toBe("Seguimiento activado · despedida como el negocio");
  });
});

describe("la tarjeta del agente", () => {
  function pintarTarjeta() {
    render(
      <AgentCard
        businessId={NEGOCIO}
        agent={VENTAS}
        followUps={DE_VENTAS}
        autoClose={GENERAL}
        canEditFollowUps
        dataFields={[dato({ key: "edad" })]}
        dataCatalog={[]}
        dataSuggestions={[]}
      />,
    );
  }

  it("Configurar ya no despliega el seguimiento: va en su propio modal", () => {
    pintarTarjeta();
    fireEvent.click(screen.getByRole("button", { name: /Configurar/ }));
    expect(screen.queryByText("Seguimientos automaticos")).toBeNull();
    expect(screen.queryByText("Datos que debe recopilar")).toBeNull();
    expect(screen.getByText("Probar el agente")).toBeTruthy();
  });

  it("el boton Seguimiento abre el modal de ese agente", () => {
    pintarTarjeta();
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Seguimiento personalizado de Ventas" }));
    const modal = screen.getByRole("dialog");
    expect(within(modal).getByRole("heading", { name: "Seguimiento personalizado: Ventas" })).toBeTruthy();

    cerrarConLaX();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
