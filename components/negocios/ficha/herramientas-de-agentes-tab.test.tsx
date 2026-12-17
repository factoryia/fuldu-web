import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AgentToolCategory, AgentToolInheritancePlan, BusinessAgentTool, BusinessAgentTools } from "@/types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
// Las acciones son de servidor: aqui se prueba lo que la pantalla les manda y
// como ensena lo que contestan.
vi.mock("@/lib/actions/herramientas-del-negocio", () => ({
  guardarHerramientasDelNegocioAction: vi.fn(),
  herramientasDelNegocioAction: vi.fn(),
  prepararLaHerenciaAction: vi.fn(),
  vistaPreviaDeLaHerenciaAction: vi.fn(),
}));
const toastSuccess = vi.fn();
vi.mock("@/lib/actions/gobierno-de-herramientas", () => ({
  cambiarModoAction: vi.fn(),
  decidirExcepcionAction: vi.fn(),
  diferenciasDeLaSombraAction: vi.fn(),
  ejecutarLoteAction: vi.fn(),
  excepcionesDeModuloAction: vi.fn(),
  gobiernoDelNegocioAction: vi.fn(),
  reconocerDiferenciasAction: vi.fn(),
  registrarComoNuevoAction: vi.fn(),
  resolucionDelAgenteAction: vi.fn(),
  vistaGlobalDelGobiernoAction: vi.fn(),
}));
vi.mock("@/lib/actions/herramientas-del-agente", () => ({
  cambiarHerramientasDelAgentePlataformaAction: vi.fn(),
  herramientasDelAgentePlataformaAction: vi.fn(),
}));
vi.mock("@/lib/toast", () => ({ toast: { success: (m: string) => toastSuccess(m), error: vi.fn() } }));

const { HerramientasDeAgentesTab } = await import("./herramientas-de-agentes-tab");

const NEGOCIO = "6f1c2a52-1f0e-4f43-9d55-2b1d3c4e5f60";

const CATEGORIAS: AgentToolCategory[] = [
  { key: "CHATS", label: "Chats", position: 10, productModule: null, system: false },
  { key: "RESERVAS", label: "Reservas", position: 60, productModule: "RESERVATIONS", system: false },
  { key: "EVENTOS", label: "Eventos", position: 70, productModule: "EVENTS", system: false },
  { key: "SEDES", label: "Sedes", position: 80, productModule: "BRANCHES", system: false },
  { key: "OTROS", label: "Otros", position: 1000, productModule: null, system: true },
];

function herramienta(extra: Partial<BusinessAgentTool> & { key: string; label: string }): BusinessAgentTool {
  return {
    description: `Lo que hace ${extra.label}`,
    categories: [],
    requiredModules: [],
    missingModules: [],
    assignmentMode: "MANUAL",
    mandatory: false,
    catalogStatus: "PUBLICADA",
    inCode: true,
    configured: true,
    enabled: true,
    origin: "HEREDADA",
    conditionsToday: null,
    editable: true,
    warnings: [],
    status: extra.status ?? (extra.mandatory ? "OBLIGATORIA" : extra.catalogStatus === "RETIRADA" ? "RETIRADA_DEL_CATALOGO"
      : extra.configured === false ? "NO_HABILITADA" : extra.enabled === false ? "DESHABILITADA_POR_EL_SUPERADMIN" : "HABILITADA"),
    ...extra,
  };
}

const PASAR = herramienta({ key: "pasar_a_una_persona", label: "Pasar a una persona", categories: ["CHATS"],
  mandatory: true, editable: false });
const SEDES = herramienta({ key: "consultar_sedes", label: "Consultar sedes", categories: ["SEDES"],
  requiredModules: ["BRANCHES"], missingModules: ["BRANCHES"], warnings: ["HEREDADA_SIN_MODULO"] });
const RESERVAR = herramienta({ key: "reservar_mesa", label: "Reservar mesa", categories: ["RESERVAS", "EVENTOS"],
  requiredModules: ["RESERVATIONS"] });
const PQRS = herramienta({ key: "registrar_pqrs", label: "Registrar PQRS", categories: ["CHATS"], enabled: false,
  origin: "PLATAFORMA" });
const RETIRADA = herramienta({ key: "simular_plan_empresa", label: "Simulador del plan", categories: ["OTROS"],
  catalogStatus: "RETIRADA", editable: false, warnings: ["RETIRADA_DEL_CATALOGO"] });

function ficha(extra: Partial<BusinessAgentTools> = {}): BusinessAgentTools {
  return {
    businessId: NEGOCIO,
    businessName: "Alfa",
    activeModules: ["RESERVATIONS"],
    mode: "LEGADO",
    modeExplicit: false,
    inheritance: { status: "COMPLETA", version: "H1-2026-11-09", pending: [] },
    editable: true,
    version: "v1",
    tools: [PASAR, SEDES, RESERVAR, PQRS, RETIRADA],
    summary: { enabled: 4, disabled: 1, notConfigured: 0, inherited: 4, inheritedToReview: 1, mandatory: 1 },
    hiddenForInactiveModules: 0,
    hiddenEnabled: [],
    ...extra,
  };
}

const guardar = vi.fn();
const recargar = vi.fn();
const vistaPrevia = vi.fn();
const heredar = vi.fn();

beforeEach(() => {
  // jsdom no implementa el modal nativo.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  for (const f of [guardar, recargar, vistaPrevia, heredar, refresh, toastSuccess]) f.mockReset();
});

function pintar(inicial: BusinessAgentTools = ficha()) {
  return render(
    <HerramientasDeAgentesTab
      businessId={NEGOCIO}
      inicial={inicial}
      categorias={CATEGORIAS}
      guardar={guardar}
      recargar={recargar}
      vistaPrevia={vistaPrevia}
      heredar={heredar}
    />,
  );
}

const casilla = (nombre: string, categoria: string) =>
  screen.getByRole("checkbox", { name: `${nombre} (${categoria})` }) as HTMLInputElement;
const filas = (clave: string) => Array.from(document.querySelectorAll(`[data-herramienta="${clave}"]`)) as HTMLElement[];

describe("la pestana Herramientas de agentes", () => {
  it("avisa que esta en preparacion y resume el negocio: nombre, modo LEGADO, herencia y cifras", () => {
    pintar();

    expect(screen.getByText(/continuan utilizando las herramientas del sistema anterior/)).toBeTruthy();
    const resumen = within(screen.getByRole("region", { name: "Resumen" }));
    expect(resumen.getByText("Alfa")).toBeTruthy();
    expect(resumen.getByText("Modo LEGADO")).toBeTruthy();
    expect(resumen.getByText(/Es el modo por defecto/)).toBeTruthy();
    expect(resumen.getByText("Herencia: Preparada")).toBeTruthy();
    expect(resumen.getByText("Heredadas por revisar").nextElementSibling?.textContent).toBe("1");
    expect(resumen.getByText("Obligatorias").nextElementSibling?.textContent).toBe("1");
  });

  it("agrupa por categoria: la que esta en dos sale en las dos y comparte la casilla", () => {
    pintar();

    expect(filas("reservar_mesa")).toHaveLength(2);
    expect(filas("reservar_mesa").map((f) => f.getAttribute("data-categoria"))).toEqual(["Reservas", "Eventos"]);

    fireEvent.click(casilla("Reservar mesa", "Reservas"));
    expect(casilla("Reservar mesa", "Reservas").checked).toBe(false);
    expect(casilla("Reservar mesa", "Eventos").checked).toBe(false);
    expect(within(filas("reservar_mesa")[1]).getByText("Se deshabilitara al guardar")).toBeTruthy();
  });

  it("pinta los estados: obligatoria bloqueada, retirada bloqueada, deshabilitada, modulo inactivo", () => {
    pintar();

    const pasar = casilla("Pasar a una persona", "Chats");
    expect(pasar.checked).toBe(true);
    expect(pasar.disabled).toBe(true);
    expect(within(filas("pasar_a_una_persona")[0]).getByText("Siempre disponible")).toBeTruthy();

    const retirada = casilla("Simulador del plan", "Otros");
    expect(retirada.disabled).toBe(true);
    expect(within(filas("simular_plan_empresa")[0]).getByText("Retirada del catalogo")).toBeTruthy();

    expect(casilla("Registrar PQRS", "Chats").checked).toBe(false);
    expect(within(filas("registrar_pqrs")[0]).getByText("Deshabilitada por el superadmin")).toBeTruthy();
    // El modulo apagado es un aviso: la herramienta sigue habilitada y editable.
    expect(casilla("Consultar sedes", "Sedes").checked).toBe(true);
    expect(casilla("Consultar sedes", "Sedes").disabled).toBe(false);
  });

  it("habilitar se guarda sin confirmacion, con la version y la obligatoria, y pinta lo que devolvio el backend", async () => {
    const devuelta = ficha({
      version: "v2",
      tools: [PASAR, SEDES, RESERVAR, { ...PQRS, enabled: true, status: "HABILITADA" }, RETIRADA],
    });
    guardar.mockResolvedValue({ ok: true, valor: devuelta });
    pintar();

    const boton = screen.getByRole("button", { name: "Guardar cambios" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
    fireEvent.click(casilla("Registrar PQRS", "Chats"));
    expect(boton.disabled).toBe(false);
    fireEvent.click(boton);

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("dialog")).toBeNull();
    const [negocio, cuerpo] = guardar.mock.calls[0];
    expect(negocio).toBe(NEGOCIO);
    expect(cuerpo.version).toBe("v1");
    expect([...cuerpo.tools].sort()).toEqual(
      ["consultar_sedes", "pasar_a_una_persona", "registrar_pqrs", "reservar_mesa"].sort(),
    );
    await waitFor(() => expect(toastSuccess).toHaveBeenCalled());
    expect(refresh).toHaveBeenCalled();
    expect(within(filas("registrar_pqrs")[0]).getByText("Habilitada")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Guardar cambios" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("deshabilitar pide confirmacion con la lista; cancelar no guarda y confirmar si", async () => {
    guardar.mockResolvedValue({ ok: true, valor: ficha({ version: "v2", tools: [PASAR, { ...SEDES, enabled: false,
      origin: "PLATAFORMA", status: "DESHABILITADA_POR_EL_SUPERADMIN" }, RESERVAR, PQRS, RETIRADA] }) });
    pintar();

    fireEvent.click(casilla("Consultar sedes", "Sedes"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    let modal = within(screen.getByRole("dialog"));
    expect(within(modal.getByRole("list", { name: "Herramientas a deshabilitar" })).getByText("Consultar sedes"))
      .toBeTruthy();
    fireEvent.click(modal.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(guardar).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    modal = within(screen.getByRole("dialog"));
    fireEvent.click(modal.getByRole("button", { name: "Deshabilitar y guardar" }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar.mock.calls[0][1].tools).not.toContain("consultar_sedes");
    expect(guardar.mock.calls[0][1].tools).toContain("pasar_a_una_persona");
    await waitFor(() => expect(within(filas("consultar_sedes")[0]).getByText("Deshabilitada por el superadmin")).toBeTruthy());
  });

  it("lo de un modulo inactivo no se ensena, se dice cuantas son y guardar las devuelve tal cual", async () => {
    guardar.mockResolvedValue({ ok: true, valor: ficha({ version: "v2" }) });
    pintar(ficha({ hiddenForInactiveModules: 2, hiddenEnabled: ["buscar_en_la_tienda"] }));

    expect(document.querySelector("[data-ocultas]")?.textContent).toBe(
      "2 herramientas de modulos que este negocio no tiene activos no se muestran.",
    );
    expect(document.querySelector('[data-herramienta="buscar_en_la_tienda"]')).toBeNull();
    fireEvent.click(casilla("Registrar PQRS", "Chats"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar.mock.calls[0][1].tools).toContain("buscar_en_la_tienda");
  });

  it("LEGADO sin herencia: dice que sigue el sistema anterior y no ensena cifras; SOMBRA dice que compara", () => {
    pintar(ficha({ editable: false, inheritance: { status: "PENDIENTE", version: "H1-2026-11-09", pending: [] } }));
    expect(screen.getByText("Primero, la herencia")).toBeTruthy();
    expect(document.querySelector("[data-resumen]")).toBeNull();
    expect(screen.getByText("Herencia pendiente de preparacion")).toBeTruthy();
    cleanup();

    pintar(ficha({ mode: "SOMBRA" }));
    expect(screen.getByText(/las diferencias no cambian la atencion/)).toBeTruthy();
    expect(document.querySelector("[data-resumen]")).toBeTruthy();
  });

  it("si alguien se cruzo (409), lo dice y ofrece recargar la ficha", async () => {
    guardar.mockResolvedValue({ ok: false, mensaje: "Alguien cambio estas herramientas.", conflicto: true });
    recargar.mockResolvedValue({ ok: true, valor: ficha({ version: "v9", tools: [PASAR, SEDES, RESERVAR,
      { ...PQRS, enabled: true, status: "HABILITADA" }, RETIRADA] }) });
    pintar();

    fireEvent.click(casilla("Reservar mesa", "Reservas"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Deshabilitar y guardar" }));

    await waitFor(() => expect(screen.getByText("Alguien cambio estas herramientas.")).toBeTruthy());
    expect(refresh).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Recargar la ficha" }));

    await waitFor(() => expect(recargar).toHaveBeenCalledWith(NEGOCIO));
    await waitFor(() => expect(screen.queryByText("Alguien cambio estas herramientas.")).toBeNull());
    // Lo de la ficha recargada, y la seleccion vuelve a lo guardado.
    expect(casilla("Registrar PQRS", "Chats").checked).toBe(true);
    expect(casilla("Reservar mesa", "Eventos").checked).toBe(true);
  });

  it("un error que no es de concurrencia se ensena sin ofrecer recargar", async () => {
    guardar.mockResolvedValue({ ok: false, mensaje: "No se guardo nada. Estas herramientas son obligatorias..." });
    pintar();

    fireEvent.click(casilla("Registrar PQRS", "Chats"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(screen.getByText(/No se guardo nada/)).toBeTruthy());
    expect(screen.queryByRole("button", { name: "Recargar la ficha" })).toBeNull();
    expect(casilla("Registrar PQRS", "Chats").checked).toBe(true);
  });

  it("sin la herencia preparada no se edita; la vista previa la explica y prepararla abre la edicion", async () => {
    const pendiente = ficha({
      editable: false,
      inheritance: { status: "PENDIENTE", version: "H1-2026-11-09", pending: ["consultar_sedes", "reservar_mesa"] },
      tools: [
        { ...PASAR, configured: false, origin: null },
        { ...SEDES, configured: false, enabled: false, origin: null, editable: true, status: "PENDIENTE_DE_HERENCIA" },
        { ...RESERVAR, configured: false, enabled: false, origin: null, status: "PENDIENTE_DE_HERENCIA" },
      ],
    });
    const plan: AgentToolInheritancePlan = {
      version: "H1-2026-11-09",
      applicable: true,
      toAdd: ["consultar_sedes", "pasar_a_una_persona", "reservar_mesa"],
      alreadyPresent: [],
      omitted: [{ key: "simular_plan_colaborador", reason: "NO_ESTA_EN_EL_CODIGO" }],
    };
    vistaPrevia.mockResolvedValue({ ok: true, valor: plan });
    heredar.mockResolvedValue({
      ok: true,
      valor: {
        resultado: { version: plan.version, added: plan.toAdd, alreadyPresent: [], omitted: plan.omitted,
          status: { status: "COMPLETA", version: plan.version, pending: [] } },
        ficha: ficha({ tools: [PASAR, SEDES, RESERVAR] }),
      },
    });
    pintar(pendiente);

    expect(screen.getByText("Primero, la herencia")).toBeTruthy();
    expect(casilla("Consultar sedes", "Sedes").disabled).toBe(true);
    expect(screen.getByText("Herencia: Pendiente")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Revisar y preparar la herencia" }));
    const modal = within(screen.getByRole("dialog"));
    await waitFor(() => expect(modal.getByText("Se incorporan (3)")).toBeTruthy());
    expect(vistaPrevia).toHaveBeenCalledWith(NEGOCIO);
    expect(heredar).not.toHaveBeenCalled();
    expect(within(modal.getByRole("list", { name: "Se incorporan (3)" })).getByText("Consultar sedes")).toBeTruthy();
    expect(modal.getByText("simular_plan_colaborador: No esta en el codigo")).toBeTruthy();

    fireEvent.click(modal.getByRole("button", { name: "Preparar la herencia" }));
    await waitFor(() => expect(heredar).toHaveBeenCalledWith(NEGOCIO));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(toastSuccess).toHaveBeenCalledWith("Herencia preparada: 3 incorporadas");
    expect(screen.queryByText("Primero, la herencia")).toBeNull();
    expect(casilla("Consultar sedes", "Sedes").disabled).toBe(false);
    expect(screen.getByText("Herencia: Preparada")).toBeTruthy();
  });

  it("si preparar la herencia falla, lo dice en el modal y no cambia la ficha", async () => {
    vistaPrevia.mockResolvedValue({ ok: true, valor: { version: "H1-2026-11-09", applicable: true,
      toAdd: ["reservar_mesa"], alreadyPresent: [], omitted: [] } });
    heredar.mockResolvedValue({ ok: false, mensaje: "No se pudo preparar la herencia. Intentalo de nuevo." });
    pintar(ficha({ editable: false, inheritance: { status: "PARCIAL", version: "H1-2026-11-09",
      pending: ["reservar_mesa"] } }));

    fireEvent.click(screen.getByRole("button", { name: "Revisar y preparar la herencia" }));
    const modal = within(screen.getByRole("dialog"));
    await waitFor(() => expect(modal.getByRole("button", { name: "Preparar la herencia" })).toBeTruthy());
    fireEvent.click(modal.getByRole("button", { name: "Preparar la herencia" }));

    await waitFor(() => expect(modal.getByText("No se pudo preparar la herencia. Intentalo de nuevo.")).toBeTruthy());
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Herencia: Incompleta")).toBeTruthy();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("un negocio nuevo (GOBERNADO) no ofrece herencia y se edita desde el principio", () => {
    pintar(ficha({
      mode: "GOBERNADO",
      modeExplicit: true,
      inheritance: { status: "NO_APLICA", version: "H1-2026-11-09", pending: [] },
      tools: [{ ...PASAR, origin: "PLATAFORMA" }, { ...RESERVAR, configured: false, enabled: false, origin: null, status: "NO_HABILITADA" }],
    }));

    expect(screen.getByText("Modo GOBERNADO")).toBeTruthy();
    expect(screen.queryByText(/Es el modo por defecto/)).toBeNull();
    expect(screen.getByText(/no hereda las herramientas historicas/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /herencia/ })).toBeNull();
    expect(casilla("Reservar mesa", "Reservas").disabled).toBe(false);
    expect(within(filas("reservar_mesa")[0]).getByText("No habilitada")).toBeTruthy();
  });
});
