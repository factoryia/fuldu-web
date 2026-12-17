import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AgentToolCatalogItem, AgentToolCategory, AgentToolDetail } from "@/types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
// Las acciones son de servidor: aqui se prueba lo que la pantalla les manda y
// como ensena lo que contestan.
vi.mock("@/lib/actions/herramientas-de-la-plataforma", () => ({
  guardarHerramientaDelCatalogoAction: vi.fn(),
  fichaDeHerramientaAction: vi.fn(),
}));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const { CatalogoDeHerramientas } = await import("./catalogo-de-herramientas");

const CATEGORIAS: AgentToolCategory[] = [
  { key: "CHATS", label: "Chats", position: 10, productModule: null, system: false },
  { key: "TIENDA", label: "Tienda", position: 30, productModule: "CATALOG", system: false },
  { key: "RESERVAS", label: "Reservas", position: 60, productModule: "RESERVATIONS", system: false },
  { key: "EVENTOS", label: "Eventos", position: 70, productModule: "EVENTS", system: false },
  { key: "SEDES", label: "Sedes", position: 80, productModule: "BRANCHES", system: false },
  { key: "OTROS", label: "Otros", position: 1000, productModule: null, system: true },
];

function herramienta(extra: Partial<AgentToolCatalogItem> & { key: string; label: string }): AgentToolCatalogItem {
  return {
    description: `Lo que hace ${extra.label}`,
    status: "PUBLICADA",
    categories: [],
    requiredModules: [],
    assignmentMode: "MANUAL",
    teamOnly: false,
    inCode: true,
    registered: true,
    publishable: true,
    mandatory: false,
    warnings: [],
    ...extra,
  };
}

const SEDES = herramienta({ key: "consultar_sedes", label: "Consultar sedes", categories: ["SEDES"],
  requiredModules: ["BRANCHES"] });
const RESERVAR = herramienta({ key: "reservar_mesa", label: "Reservar mesa", categories: ["RESERVAS", "EVENTOS"],
  requiredModules: ["RESERVATIONS"] });
const NUEVA = herramienta({ key: "herramienta_nueva", label: "Herramienta nueva", status: "SIN_PUBLICAR",
  registered: false, warnings: ["SIN_DECIDIR", "SIN_CATEGORIA"] });
const ANOTAR = herramienta({ key: "anotar_dato", label: "Anotar datos del cliente", categories: ["CHATS"],
  assignmentMode: "POR_CONFIGURACION_DEL_AGENTE" });
const RETIRADA = herramienta({ key: "simular_plan_empresa", label: "Simulador del plan", status: "RETIRADA",
  categories: ["OTROS"] });
const CORREO = herramienta({ key: "consultar_correo", label: "Leer el correo del negocio", status: null,
  teamOnly: true, publishable: false, registered: false, categories: [] });

const TODAS = [ANOTAR, SEDES, NUEVA, RESERVAR, RETIRADA, CORREO];

const guardar = vi.fn();
const ficha = vi.fn();

beforeEach(() => {
  // jsdom no implementa el modal nativo.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  ficha.mockResolvedValue({ ok: true, valor: { tool: SEDES, history: [] } });
});

afterEach(() => {
  cleanup();
  guardar.mockReset();
  ficha.mockReset();
  refresh.mockReset();
});

function pintar() {
  return render(<CatalogoDeHerramientas inicial={TODAS} categorias={CATEGORIAS} guardar={guardar} ficha={ficha} />);
}

const fila = (clave: string) => document.querySelector(`[data-herramienta="${clave}"]`) as HTMLElement | null;
const claves = () =>
  Array.from(document.querySelectorAll("[data-herramienta]")).map((f) => f.getAttribute("data-herramienta"));

describe("el catalogo de herramientas de los agentes", () => {
  it("pinta cada herramienta con su descripcion, categorias, modulos, asignacion, estado y alcance", () => {
    pintar();

    expect(claves()).toEqual(TODAS.map((h) => h.key));
    const sedes = within(fila("consultar_sedes")!);
    expect(sedes.getByText("Lo que hace Consultar sedes")).toBeTruthy();
    // La categoria y el modulo se llaman igual: Sedes.
    expect(sedes.getAllByText("Sedes")).toHaveLength(2);
    expect(sedes.getByText("Publicada")).toBeTruthy();
    expect(sedes.getByText("Agentes de clientes")).toBeTruthy();
    expect(within(fila("anotar_dato")!).getByText("Por configuracion del agente")).toBeTruthy();
    expect(within(fila("reservar_mesa")!).getByText("Reservas de mesa")).toBeTruthy();
  });

  it("marca las del equipo sin estado publicable, y avisa de lo que esta a medias", () => {
    pintar();

    const correo = within(fila("consultar_correo")!);
    expect(correo.getByText("Solo equipo")).toBeTruthy();
    expect(correo.getByText("No publicable")).toBeTruthy();
    expect(correo.getByRole("button", { name: "Ver Leer el correo del negocio" })).toBeTruthy();

    const nueva = within(fila("herramienta_nueva")!);
    expect(nueva.getByText("Nueva: nadie decidio si se publica")).toBeTruthy();
    expect(nueva.getByText("Otros (sin categoria)")).toBeTruthy();
  });

  it("filtra por categoria: una herramienta con varias aparece en cada una, y Otros recoge las que no tienen", () => {
    pintar();
    const categoria = screen.getByLabelText("Filtrar por categoria");

    fireEvent.change(categoria, { target: { value: "RESERVAS" } });
    expect(claves()).toEqual(["reservar_mesa"]);
    fireEvent.change(categoria, { target: { value: "EVENTOS" } });
    expect(claves()).toEqual(["reservar_mesa"]);
    fireEvent.change(categoria, { target: { value: "OTROS" } });
    expect(claves()).toEqual(["herramienta_nueva", "simular_plan_empresa"]);
    fireEvent.change(categoria, { target: { value: "TIENDA" } });
    expect(claves()).toEqual([]);
    expect(screen.getByText("Ninguna herramienta con ese filtro")).toBeTruthy();
  });

  it("filtra por estado, y las del equipo aparte", () => {
    pintar();
    const estado = screen.getByLabelText("Filtrar por estado");

    fireEvent.change(estado, { target: { value: "RETIRADA" } });
    expect(claves()).toEqual(["simular_plan_empresa"]);
    fireEvent.change(estado, { target: { value: "SIN_PUBLICAR" } });
    expect(claves()).toEqual(["herramienta_nueva"]);
    fireEvent.change(estado, { target: { value: "EQUIPO" } });
    expect(claves()).toEqual(["consultar_correo"]);
  });

  it("edita varias categorias y el estado, guarda lo que se ve y pinta lo que devolvio el backend", async () => {
    const guardada: AgentToolDetail = {
      tool: { ...SEDES, status: "RETIRADA", categories: ["OTROS", "SEDES"] },
      history: [],
    };
    guardar.mockResolvedValue({ ok: true, valor: guardada });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Editar Consultar sedes" }));
    const modal = within(screen.getByRole("dialog"));
    await waitFor(() => expect(modal.getByText("Todavia no hay cambios en la bitacora.")).toBeTruthy());
    expect(ficha).toHaveBeenCalledWith("consultar_sedes");

    const boton = modal.getByRole("button", { name: "Guardar" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);

    fireEvent.click(modal.getByLabelText("Otros"));
    fireEvent.click(modal.getByLabelText("Retirada"));
    expect(boton.disabled).toBe(false);
    fireEvent.click(boton);

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar).toHaveBeenCalledWith("consultar_sedes", { status: "RETIRADA", categories: ["SEDES", "OTROS"] });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(within(fila("consultar_sedes")!).getByText("Retirada")).toBeTruthy();
    expect(within(fila("consultar_sedes")!).getByText("Otros")).toBeTruthy();
    expect(refresh).toHaveBeenCalled();
  });

  it("ofrece solo los estados a los que se puede pasar: lo publicado se retira, no vuelve a sin publicar", async () => {
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Editar Consultar sedes" }));
    let modal = within(screen.getByRole("dialog"));
    expect(modal.getByLabelText("Publicada")).toBeTruthy();
    expect(modal.getByLabelText("Retirada")).toBeTruthy();
    expect(modal.queryByLabelText("Sin publicar")).toBeNull();
    fireEvent.click(modal.getByRole("button", { name: "Cancelar" }));

    fireEvent.click(screen.getByRole("button", { name: "Editar Herramienta nueva" }));
    modal = within(screen.getByRole("dialog"));
    expect(modal.getByLabelText("Sin publicar")).toBeTruthy();
    expect(modal.getByLabelText("Publicada")).toBeTruthy();
    expect(modal.queryByLabelText("Retirada")).toBeNull();
  });

  it("si el backend rechaza, lo dice en el modal y la tabla no cambia", async () => {
    guardar.mockResolvedValue({ ok: false, mensaje: "No existen estas categorias: INVENTADA" });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Editar Consultar sedes" }));
    const modal = within(screen.getByRole("dialog"));
    fireEvent.click(modal.getByLabelText("Retirada"));
    fireEvent.click(modal.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(modal.getByText("No existen estas categorias: INVENTADA")).toBeTruthy());
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(within(fila("consultar_sedes")!).getByText("Publicada")).toBeTruthy();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("una del equipo se ve pero no ofrece publicarla ni clasificarla", async () => {
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Ver Leer el correo del negocio" }));
    const modal = within(screen.getByRole("dialog"));

    expect(modal.getByText("Exclusiva del asistente del equipo")).toBeTruthy();
    expect(modal.queryByRole("button", { name: "Guardar" })).toBeNull();
    expect(modal.queryByRole("radio")).toBeNull();
    expect(modal.queryByRole("checkbox")).toBeNull();
  });

  it("la obligatoria sale marcada y no ofrece retirarla; sus categorias si se cambian", () => {
    const PASAR = herramienta({ key: "pasar_a_una_persona", label: "Pasar a una persona", categories: ["CHATS"],
      mandatory: true });
    render(<CatalogoDeHerramientas inicial={[PASAR, SEDES]} categorias={CATEGORIAS} guardar={guardar} ficha={ficha} />);

    expect(within(fila("pasar_a_una_persona")!).getByText("Obligatoria")).toBeTruthy();
    expect(within(fila("consultar_sedes")!).queryByText("Obligatoria")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Editar Pasar a una persona" }));
    const modal = within(screen.getByRole("dialog"));
    expect(modal.getByText("Obligatoria para los agentes de clientes")).toBeTruthy();
    expect(modal.getByLabelText("Publicada")).toBeTruthy();
    expect(modal.queryByLabelText("Retirada")).toBeNull();
    expect(modal.queryByLabelText("Sin publicar")).toBeNull();
    expect(modal.getByLabelText("Otros")).toBeTruthy();
  });

  it("si no se puede leer el historial, el modal se ensena igual y lo dice", async () => {
    ficha.mockResolvedValue({ ok: false, mensaje: "No se pudo leer el historial de la herramienta." });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Editar Consultar sedes" }));
    const modal = within(screen.getByRole("dialog"));

    await waitFor(() => expect(modal.getByText("No se pudo leer el historial de la herramienta.")).toBeTruthy());
    expect(modal.getByRole("button", { name: "Guardar" })).toBeTruthy();
  });
});
