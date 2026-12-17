import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AgentToolItem, AgentTools } from "@/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/actions/agents", () => ({ saveAgentAction: vi.fn() }));
const toastSuccess = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { success: (m: string) => toastSuccess(m), error: vi.fn() } }));

const { EditorDeHerramientasDelAgente, HerramientasDelAgenteDialog, SelectorDeHerramientas } = await import(
  "./herramientas-del-agente"
);
const { AgentForm } = await import("./agent-form");

function herramienta(extra: Partial<AgentToolItem> & { key: string; label: string }): AgentToolItem {
  return {
    description: `Lo que hace ${extra.label}`,
    categories: ["OTROS"],
    requiredModules: [],
    missingModules: [],
    assignmentMode: "MANUAL",
    mandatory: false,
    derived: false,
    catalogStatus: "PUBLICADA",
    inCode: true,
    business: { configured: true, enabled: true, origin: "HEREDADA" },
    assigned: false,
    origin: null,
    reviewedAt: null,
    selectable: true,
    removable: false,
    reviewable: false,
    restrictions: [],
    activeByConfiguration: null,
    conditionsToday: null,
    status: extra.status ?? (extra.mandatory ? "OBLIGATORIA" : extra.derived ? "DERIVADA"
      : extra.business && extra.business.configured && !extra.business.enabled ? "DESHABILITADA_POR_EL_SUPERADMIN"
      : extra.origin === "HEREDADA" ? "HEREDADA" : extra.origin === "ASIGNADA" ? "ASIGNADA" : "DISPONIBLE"),
    ...extra,
  };
}

const PASAR = herramienta({ key: "pasar_a_una_persona", label: "Pasar a una persona", categories: ["CHATS"],
  mandatory: true, selectable: false, restrictions: ["OBLIGATORIA"] });
const ANOTAR = herramienta({ key: "anotar_dato", label: "Anotar dato", categories: ["CHATS"], derived: true,
  assignmentMode: "POR_CONFIGURACION_DEL_AGENTE", selectable: false, restrictions: ["DERIVADA"],
  activeByConfiguration: true });
const AGENDAR = herramienta({ key: "agendar_cita", label: "Agendar cita", categories: ["AGENDA", "CHATS"] });
const RESERVAR = herramienta({ key: "reservar_mesa", label: "Reservar mesa", categories: ["RESERVAS"],
  assigned: true, origin: "HEREDADA", selectable: false, removable: true, reviewable: true });
const PQRS = herramienta({ key: "registrar_pqrs", label: "Registrar PQRS", categories: ["PQRS"], selectable: false,
  business: { configured: true, enabled: false, origin: "PLATAFORMA" }, restrictions: ["DESHABILITADA_EN_EL_NEGOCIO"] });

const CATEGORIAS = [
  { key: "CHATS", label: "Chats", position: 10, system: false },
  { key: "PQRS", label: "PQRS", position: 40, system: false },
  { key: "AGENDA", label: "Agenda", position: 50, system: false },
  { key: "RESERVAS", label: "Reservas", position: 60, system: false },
  { key: "OTROS", label: "Otros", position: 1000, system: true },
];

function vista(extra: Partial<AgentTools> = {}): AgentTools {
  return {
    businessId: "b1",
    agentId: "a1",
    agentName: "Ana",
    inheritance: "COMPLETA",
    inheritanceVersion: "A1-2026-11-09",
    businessInheritance: { status: "COMPLETA", version: "H1-2026-11-09", pending: [] },
    editable: true,
    version: "v1",
    tools: [PASAR, ANOTAR, AGENDAR, RESERVAR, PQRS],
    summary: { assigned: 1, inherited: 1, inheritedToReview: 1, assignedManually: 0, mandatory: 1, derived: 1 },
    categories: CATEGORIAS,
    governanceMode: "LEGADO",
    hiddenForInactiveModules: 0,
    ...extra,
  };
}

const guardar = vi.fn();
const recargar = vi.fn();

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  for (const f of [guardar, recargar, toastSuccess]) f.mockReset();
});

function pintar(inicial: AgentTools = vista(), puedeEditar = true) {
  return render(
    <EditorDeHerramientasDelAgente inicial={inicial} guardar={guardar} recargar={recargar} puedeEditar={puedeEditar} />,
  );
}

const casilla = (nombre: string, categoria: string) =>
  screen.getByRole("checkbox", { name: `${nombre} (${categoria})` }) as HTMLInputElement;
const filas = (clave: string) => Array.from(document.querySelectorAll(`[data-herramienta="${clave}"]`)) as HTMLElement[];

describe("las herramientas de un agente que ya existe", () => {
  it("avisa que estan en preparacion, agrupa por categoria y una en dos categorias comparte la casilla", () => {
    pintar();

    expect(screen.getByText(/continuan utilizando las herramientas del sistema anterior/)).toBeTruthy();
    expect(filas("agendar_cita").map((f) => f.getAttribute("data-categoria"))).toEqual(["Chats", "Agenda"]);
    fireEvent.click(casilla("Agendar cita", "Agenda"));
    expect(casilla("Agendar cita", "Agenda").checked).toBe(true);
    expect(casilla("Agendar cita", "Chats").checked).toBe(true);
    expect(within(filas("agendar_cita")[0]).getByText("Se agregara al guardar")).toBeTruthy();
  });

  it("la obligatoria y las derivadas se ensenan sin poder tocarse; la heredada lleva su distintivo", () => {
    pintar();

    expect(casilla("Pasar a una persona", "Chats").checked).toBe(true);
    expect(casilla("Pasar a una persona", "Chats").disabled).toBe(true);
    expect(casilla("Anotar dato", "Chats").disabled).toBe(true);
    expect(within(filas("anotar_dato")[0]).getByText(/datos que el agente tiene que recopilar/)).toBeTruthy();
    expect(within(filas("reservar_mesa")[0]).getByText("Conservada del sistema anterior")).toBeTruthy();
    expect(casilla("Registrar PQRS", "PQRS").disabled).toBe(true);
    expect(within(filas("registrar_pqrs")[0]).getByText("Deshabilitada por el superadmin")).toBeTruthy();
    // Un estado por herramienta: nada de "No se puede elegir: ...; ...; ...".
    expect(screen.queryByText(/No se puede elegir/)).toBeNull();
  });

  it("agregar se guarda sin confirmacion y manda solo la diferencia", async () => {
    guardar.mockResolvedValue({ ok: true, valor: vista({ version: "v2",
      tools: [PASAR, ANOTAR, { ...AGENDAR, status: "ASIGNADA", assigned: true, origin: "ASIGNADA", selectable: false, removable: true },
        RESERVAR, PQRS] }) });
    pintar();

    fireEvent.click(casilla("Agendar cita", "Chats"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar herramientas" }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar).toHaveBeenCalledWith({ version: "v1", agregar: ["agendar_cita"], quitar: [], marcarRevisadas: [] });
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(within(filas("agendar_cita")[0]).getByText("Seleccionada para este agente")).toBeTruthy());
    expect(toastSuccess).toHaveBeenCalled();
  });

  it("retirar una heredada pide confirmacion; cancelar no guarda y confirmar si", async () => {
    guardar.mockResolvedValue({ ok: true, valor: vista({ version: "v2", tools: [PASAR, ANOTAR, AGENDAR,
      { ...RESERVAR, assigned: false, origin: null, selectable: true, removable: false, reviewable: false }, PQRS] }) });
    pintar();

    fireEvent.click(casilla("Reservar mesa", "Reservas"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar herramientas" }));
    let modal = within(screen.getByRole("dialog"));
    expect(within(modal.getByRole("list", { name: "Heredadas a retirar" })).getByText("Reservar mesa")).toBeTruthy();
    fireEvent.click(modal.getByRole("button", { name: "Cancelar" }));
    expect(guardar).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Guardar herramientas" }));
    modal = within(screen.getByRole("dialog"));
    fireEvent.click(modal.getByRole("button", { name: "Retirar y guardar" }));

    await waitFor(() => expect(guardar).toHaveBeenCalledWith({ version: "v1", agregar: [], quitar: ["reservar_mesa"],
      marcarRevisadas: [] }));
  });

  it("revisar una heredada la manda en marcarRevisadas sin retirarla", async () => {
    guardar.mockResolvedValue({ ok: true, valor: vista({ version: "v2" }) });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Marcar como revisada" }));
    expect(screen.getByText("Se marcara como revisada al guardar")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Guardar herramientas" }));

    await waitFor(() => expect(guardar).toHaveBeenCalledWith({ version: "v1", agregar: [], quitar: [],
      marcarRevisadas: ["reservar_mesa"] }));
  });

  it("un 409 ofrece recargar y un 400 solo lo dice", async () => {
    guardar.mockResolvedValueOnce({ ok: false, mensaje: "Las herramientas cambiaron.", conflicto: true });
    recargar.mockResolvedValue({ ok: true, valor: vista({ version: "v9" }) });
    pintar();

    fireEvent.click(casilla("Agendar cita", "Chats"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar herramientas" }));
    await waitFor(() => expect(screen.getByText("Las herramientas cambiaron.")).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Recargar" }));
    await waitFor(() => expect(recargar).toHaveBeenCalled());
    await waitFor(() => expect(casilla("Agendar cita", "Chats").checked).toBe(false));

    guardar.mockResolvedValueOnce({ ok: false, mensaje: "No se guardo nada. Estas herramientas..." });
    fireEvent.click(casilla("Agendar cita", "Chats"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar herramientas" }));
    await waitFor(() => expect(screen.getByText(/No se guardo nada/)).toBeTruthy());
    expect(screen.queryByRole("button", { name: "Recargar" })).toBeNull();
  });

  it("un agente que espera su herencia, o sin permiso para cambiar: se ve y no se toca", () => {
    pintar(vista({ inheritance: "PENDIENTE", editable: false }));
    expect(screen.getByText("Herencia pendiente")).toBeTruthy();
    // Sin herencia, los ceros no son capacidades: no se ensenan cifras.
    expect(document.querySelector("[data-resumen]")).toBeNull();
    expect(screen.getByText("Herencia pendiente de preparacion")).toBeTruthy();
    expect(screen.getByText(/todavia recibe sus herramientas por el mecanismo anterior/)).toBeTruthy();
    expect(casilla("Agendar cita", "Chats").disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Guardar herramientas" })).toBeNull();
    cleanup();

    pintar(vista({ hiddenForInactiveModules: 1 }), false);
    expect(document.querySelector("[data-ocultas]")?.textContent).toBe(
      "1 herramienta de un modulo que este negocio no tiene activo no se muestra.",
    );
    expect(document.querySelector("[data-resumen]")).toBeTruthy();
    expect(casilla("Agendar cita", "Chats").disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Guardar herramientas" })).toBeNull();
  });

  it("el dialogo de la tarjeta las carga al abrir y dice si no pudo", async () => {
    const cargar = vi.fn().mockResolvedValue({ ok: true, valor: vista() });
    render(<HerramientasDelAgenteDialog agentName="Ana" cargar={cargar} guardar={guardar} puedeEditar onClose={() => {}} />);
    await waitFor(() => expect(screen.getByRole("checkbox", { name: "Agendar cita (Chats)" })).toBeTruthy());
    expect(cargar).toHaveBeenCalledTimes(1);
    cleanup();

    const falla = vi.fn().mockResolvedValue({ ok: false, mensaje: "No tienes permiso para esto." });
    render(<HerramientasDelAgenteDialog agentName="Ana" cargar={falla} guardar={guardar} puedeEditar onClose={() => {}} />);
    await waitFor(() => expect(screen.getByText("No tienes permiso para esto.")).toBeTruthy());
  });
});

describe("las herramientas al crear un agente", () => {
  function Alta({ inicial }: { inicial: AgentTools }) {
    const [seleccion, setSeleccion] = useState<Set<string>>(() => new Set());
    return (
      <AgentForm
        businessId="b1"
        herramientas={{
          vista: inicial,
          seleccion,
          onAlternar: (k) =>
            setSeleccion((antes) => {
              const d = new Set(antes);
              if (d.has(k)) d.delete(k);
              else d.add(k);
              return d;
            }),
        }}
      />
    );
  }

  const nueva = vista({ agentId: null, agentName: null, inheritance: "NUEVO",
    tools: [PASAR, { ...ANOTAR, activeByConfiguration: null }, AGENDAR, { ...RESERVAR, assigned: false, origin: null,
      selectable: true, removable: false, reviewable: false }, PQRS] });

  it("ninguna opcional viene marcada y las elegidas viajan con el formulario", () => {
    const { container } = render(<Alta inicial={nueva} />);

    const seccion = within(screen.getByRole("region", { name: "Herramientas del agente" }));
    expect(seccion.getByText(/continuan utilizando las herramientas del sistema anterior/)).toBeTruthy();
    expect(casilla("Agendar cita", "Agenda").checked).toBe(false);
    expect(casilla("Reservar mesa", "Reservas").checked).toBe(false);
    expect(casilla("Pasar a una persona", "Chats").checked).toBe(true);
    const tools = () =>
      Array.from(container.querySelectorAll('input[type="hidden"][name="tools"]')).map((i) => (i as HTMLInputElement).value);
    expect(tools()).toEqual([]);
    expect(container.querySelector('input[name="conHerramientas"]')).toBeTruthy();

    fireEvent.click(casilla("Agendar cita", "Agenda"));
    fireEvent.click(casilla("Reservar mesa", "Reservas"));
    expect(tools().sort()).toEqual(["agendar_cita", "reservar_mesa"]);
    expect(casilla("Agendar cita", "Chats").checked).toBe(true);
  });

  it("al editar un agente no aparece la seccion: sus herramientas van aparte", () => {
    render(
      <AgentForm
        businessId="b1"
        agent={{ id: "a1", name: "Ana", role: "", topics: "", tone: "CERCANO", instructions: "", autoReply: false,
          channel: null } as never}
        herramientas={{ vista: nueva, seleccion: new Set(), onAlternar: () => {} }}
      />,
    );
    expect(screen.queryByRole("region", { name: "Herramientas del agente" })).toBeNull();
  });

  it("el selector solo, sin quien lo cambie, no deja tocar nada", () => {
    render(<SelectorDeHerramientas vista={nueva} seleccion={new Set()} />);
    expect(casilla("Agendar cita", "Agenda").disabled).toBe(true);
  });
});
