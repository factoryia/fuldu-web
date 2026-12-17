import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AgentTools, AgentsInheritancePreview, PlatformAgentSummary } from "@/types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
vi.mock("@/lib/actions/herramientas-del-agente", () => ({
  agentesDelNegocioAction: vi.fn(),
  cambiarHerramientasDelAgentePlataformaAction: vi.fn(),
  fichaDelAgenteAction: vi.fn(),
  herramientasDelAgentePlataformaAction: vi.fn(),
  heredarHerramientasDeAgentesAction: vi.fn(),
  vistaPreviaDeLaHerenciaDeAgentesAction: vi.fn(),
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
vi.mock("@/lib/toast", () => ({ toast: { success: (m: string) => toastSuccess(m), error: vi.fn() } }));

const { AgentesTab } = await import("./agentes-tab");

const NEGOCIO = "6f1c2a52-1f0e-4f43-9d55-2b1d3c4e5f60";

function agente(extra: Partial<PlatformAgentSummary> & { id: string; name: string }): PlatformAgentSummary {
  return {
    role: "ventas", topics: "pedidos", channel: "META", enabled: true, autoReply: true, reception: false,
    tone: "CERCANO", addressForm: null, salesMode: null, productPresentation: null, instructionsLength: 1200,
    createdAt: "2026-10-01T00:00:00Z", followUp: { reminder: "HEREDA", farewell: "ACTIVO", customTexts: false },
    dataFields: [{ key: "edad", label: "Edad", required: true, enabled: true }],
    documents: { used: 3, exclusive: 1, sendable: 2 },
    tools: { inheritance: "PENDIENTE", assigned: 0, inherited: 0, inheritedToReview: 0, assignedManually: 0 },
    ...extra,
  };
}

const ANA = agente({ id: "a1", name: "Ana" });
const BETO = agente({ id: "a2", name: "Beto", channel: null, autoReply: false,
  tools: { inheritance: "COMPLETA", assigned: 18, inherited: 18, inheritedToReview: 17, assignedManually: 0 } });

function previa(extra: Partial<AgentsInheritancePreview> = {}): AgentsInheritancePreview {
  return {
    businessId: NEGOCIO, version: "A1-2026-11-09", tools: Array.from({ length: 18 }, (_, i) => `h${i}`),
    businessInheritance: { status: "COMPLETA", version: "H1-2026-11-09", pending: [] }, applicable: true, ready: true,
    blocks: [],
    agents: [
      { agentId: "a1", name: "Ana", status: "PENDIENTE", toAdd: Array.from({ length: 18 }, (_, i) => `h${i}`), alreadyHas: [] },
      { agentId: "a2", name: "Beto", status: "COMPLETA", toAdd: [], alreadyHas: [] },
    ],
    counts: { total: 2, complete: 1, pending: 1, incomplete: 0, newAgents: 0, notApplicable: 0, blocked: 0 },
    ...extra,
  };
}

function herramientasDe(): AgentTools {
  return {
    businessId: NEGOCIO, agentId: "a1", agentName: "Ana", inheritance: "PENDIENTE", inheritanceVersion: null, hiddenForInactiveModules: 0,
    businessInheritance: { status: "COMPLETA", version: "H1-2026-11-09", pending: [] }, editable: false, version: "v1",
    tools: [{
      key: "agendar_cita", label: "Agendar cita", description: "Aparta el dia", categories: ["AGENDA"], requiredModules: [],
      missingModules: [], assignmentMode: "MANUAL", mandatory: false, derived: false, catalogStatus: "PUBLICADA",
      inCode: true, business: { configured: true, enabled: true, origin: "HEREDADA" }, assigned: false, origin: null,
      reviewedAt: null, selectable: false, removable: false, reviewable: false,
      restrictions: ["HERENCIA_DEL_AGENTE_PENDIENTE"], activeByConfiguration: null, conditionsToday: null, status: "PENDIENTE_DE_HERENCIA",
    }],
    summary: { assigned: 0, inherited: 0, inheritedToReview: 0, assignedManually: 0, mandatory: 0, derived: 0 },
    categories: [{ key: "AGENDA", label: "Agenda", position: 50, system: false }],
    governanceMode: "LEGADO",
  };
}

const acciones = {
  recargarLista: vi.fn(),
  ficha: vi.fn(),
  herramientas: vi.fn(),
  guardar: vi.fn(),
  vistaPrevia: vi.fn(),
  heredar: vi.fn(),
};

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  acciones.recargarLista.mockResolvedValue({ ok: true, valor: [ANA, BETO] });
  acciones.vistaPrevia.mockResolvedValue({ ok: true, valor: previa() });
});

afterEach(() => {
  cleanup();
  for (const f of [...Object.values(acciones), refresh, toastSuccess]) f.mockReset();
});

function pintar(herencia: AgentsInheritancePreview | null = previa()) {
  return render(<AgentesTab businessId={NEGOCIO} inicial={[ANA, BETO]} herencia={herencia} acciones={acciones} />);
}

const fila = (id: string) => document.querySelector(`[data-agente="${id}"]`) as HTMLElement;

describe("la pestana Agentes de la ficha del negocio", () => {
  it("lista los agentes con canal, estado, respuesta, herramientas y herencia, y no ejecuta nada al abrir", () => {
    pintar();

    expect(screen.getByText(/continuan utilizando las herramientas del sistema anterior/)).toBeTruthy();
    const ana = within(fila("a1"));
    expect(ana.getByText("Ana")).toBeTruthy();
    expect(ana.getByText("WhatsApp")).toBeTruthy();
    expect(ana.getByText("Responde solo")).toBeTruthy();
    expect(ana.getByText("Herencia pendiente")).toBeTruthy();
    const beto = within(fila("a2"));
    expect(beto.getByText("Todos")).toBeTruthy();
    expect(beto.getByText("(17 sin revisar)")).toBeTruthy();
    expect(beto.getByText("Herencia preparada")).toBeTruthy();
    const panel = within(screen.getByRole("region", { name: "Herencia de los agentes" }));
    expect(panel.getByText("Pendientes").nextElementSibling?.textContent).toBe("1");
    expect(acciones.heredar).not.toHaveBeenCalled();
    expect(acciones.vistaPrevia).not.toHaveBeenCalled();
  });

  it("la herencia por negocio: vista previa, confirmacion y resultado por agente", async () => {
    acciones.heredar.mockResolvedValue({ ok: true, valor: {
      businessId: NEGOCIO, version: "A1-2026-11-09",
      agents: [
        { agentId: "a1", name: "Ana", result: "COMPLETADA", added: Array.from({ length: 18 }, (_, i) => `h${i}`), error: null },
        { agentId: "a2", name: "Beto", result: "YA_ESTABA", added: [], error: null },
      ],
      after: previa({ counts: { total: 2, complete: 2, pending: 0, incomplete: 0, newAgents: 0, notApplicable: 0, blocked: 0 } }),
    } });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Revisar y preparar la herencia" }));
    const modal = within(screen.getByRole("dialog"));
    await waitFor(() => expect(modal.getByText(/se le incorporan 18/)).toBeTruthy());
    expect(acciones.heredar).not.toHaveBeenCalled();

    fireEvent.click(modal.getByRole("button", { name: "Preparar la herencia de 1 agente" }));

    await waitFor(() => expect(acciones.heredar).toHaveBeenCalledWith(NEGOCIO));
    const resultado = within(await waitFor(() => modal.getByRole("list", { name: "Resultado por agente" })));
    expect(resultado.getByText("Herencia completada: 18 incorporadas")).toBeTruthy();
    expect(resultado.getByText("Ya la tenia")).toBeTruthy();
    expect(toastSuccess).toHaveBeenCalledWith("Herencia completada en 1 agentes");
  });

  it("sin la disponibilidad del negocio o con historicas que faltan, lo dice y no ofrece ejecutar", async () => {
    pintar(previa({
      ready: false,
      businessInheritance: { status: "PENDIENTE", version: "H1-2026-11-09", pending: ["a"] },
      blocks: [{ key: "simular_plan_empresa", reason: "RETIRADA" }],
    }));

    expect(screen.getByText("Primero, la disponibilidad del negocio")).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "Herramientas que faltan" })).getByText(/Retirada del catalogo/))
      .toBeTruthy();
    acciones.vistaPrevia.mockResolvedValue({ ok: true, valor: previa({ ready: false,
      blocks: [{ key: "simular_plan_empresa", reason: "RETIRADA" }] }) });
    fireEvent.click(screen.getByRole("button", { name: "Revisar y preparar la herencia" }));
    const modal = within(screen.getByRole("dialog"));
    await waitFor(() => expect(modal.getByText("No se puede completar")).toBeTruthy());
    expect(modal.queryByRole("button", { name: /Preparar la herencia de/ })).toBeNull();
  });

  it("el detalle ensena las propiedades sin el manual y permite preparar la herencia de ese agente", async () => {
    acciones.ficha.mockResolvedValue({ ok: true, valor: { agent: ANA, tools: herramientasDe() } });
    acciones.heredar.mockResolvedValue({ ok: true, valor: {
      businessId: NEGOCIO, version: "A1-2026-11-09",
      agents: [{ agentId: "a1", name: "Ana", result: "COMPLETADA", added: ["agendar_cita"], error: null }],
      after: previa(),
    } });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Ver Ana" }));
    const modal = within(screen.getByRole("dialog"));
    await waitFor(() => expect(modal.getByText("Solo lectura: se editan en /agentes del negocio")).toBeTruthy());
    expect(acciones.ficha).toHaveBeenCalledWith(NEGOCIO, "a1");
    expect(modal.getByText("1.200 caracteres")).toBeTruthy();
    expect(modal.getByText("Edad")).toBeTruthy();
    expect(modal.getByText(/Usa 3 \(1 solo suyos\), 2 enviables/)).toBeTruthy();
    expect(modal.getByRole("region", { name: "Herramientas asignadas" })).toBeTruthy();
    expect((modal.getByRole("checkbox", { name: "Agendar cita (Agenda)" }) as HTMLInputElement).disabled).toBe(true);

    fireEvent.click(modal.getByRole("button", { name: "Preparar su herencia" }));
    await waitFor(() => expect(acciones.heredar).toHaveBeenCalledWith(NEGOCIO, "a1"));
    await waitFor(() => expect(acciones.ficha).toHaveBeenCalledTimes(2));
  });

  it("fase 5: en GOBERNADO el aviso cambia; un agente sin marca se registra como nuevo y se ve su resolucion", async () => {
    const registrar = vi.fn().mockResolvedValue({ ok: true, valor: null });
    const resolucion = vi.fn().mockResolvedValue({ ok: true, valor: {
      businessId: NEGOCIO, agentId: "a1", mode: "GOBERNADO", inheritance: "NO_APLICA", eligible: false,
      legacy: ["pasar_a_una_persona", "agendar_cita"], governed: ["pasar_a_una_persona"],
      effective: ["pasar_a_una_persona"], effectiveSource: "GOBERNADO",
      decisions: [
        { key: "pasar_a_una_persona", label: "Pasar a una persona", categories: [], provenance: "OBLIGATORIA",
          origin: null, delivered: true, exclusion: null, module: null, conditions: null, inLegacy: true },
        { key: "agendar_cita", label: "Agendar cita", categories: ["AGENDA"], provenance: "SIN_ASIGNAR",
          origin: null, delivered: false, exclusion: "HERENCIA_DEL_AGENTE_PENDIENTE", module: null, conditions: null,
          inLegacy: true },
      ],
      differences: [{ tool: "agendar_cita", kind: "FALTARIA_EN_GOBERNADO", reason: "HERENCIA_DEL_AGENTE_PENDIENTE",
        technical: false }],
      outOfReach: [], error: null, at: "2026-11-10T15:00:00Z",
    } });
    const sinMarca = { ...herramientasDe(), inheritance: "NO_APLICA" as const, governanceMode: "GOBERNADO" as const };
    acciones.ficha.mockResolvedValue({ ok: true, valor: { agent: ANA, tools: sinMarca } });
    render(<AgentesTab businessId={NEGOCIO} inicial={[ANA]} herencia={null} modo="GOBERNADO"
      acciones={{ ...acciones, registrarComoNuevo: registrar, resolucion }} />);

    expect(screen.getByText("Gobierno activo")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ver Ana" }));
    const modal = within(screen.getByRole("dialog"));
    await waitFor(() => expect(modal.getByText("Agente sin marca")).toBeTruthy());

    fireEvent.click(modal.getByRole("button", { name: "Calcular" }));
    const tabla = within(await waitFor(() => modal.getByRole("region", { name: "Resolucion de herramientas" })));
    await waitFor(() => expect(tabla.getByText(/hoy recibe 1 herramienta/)).toBeTruthy());
    expect(tabla.getByText("El agente no tiene su herencia completa")).toBeTruthy();
    expect(registrar).not.toHaveBeenCalled();

    fireEvent.click(modal.getByRole("button", { name: "Registrar como nuevo" }));
    await waitFor(() => expect(registrar).toHaveBeenCalledWith(NEGOCIO, "a1"));
    expect(toastSuccess).toHaveBeenCalledWith("Ana: registrado como nuevo");
  });
});
