import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AgentAction, AgentToolItem, AgentTools } from "@/types";

/**
 * El alta de un agente (fase 6): la lista de la izquierda dice lo que el agente
 * recibira de verdad, y un agente que contestara solo sin herramientas en un
 * negocio GOBERNADO se avisa, sin elegir nada por nadie.
 */
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/actions/agents", () => ({ saveAgentAction: vi.fn(), draftAgentAction: vi.fn() }));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const { NuevoAgente } = await import("./nuevo-agente");

afterEach(cleanup);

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

function vista(modo: AgentTools["governanceMode"]): AgentTools {
  return {
    businessId: "b1",
    agentId: null,
    agentName: null,
    inheritance: "NUEVO",
    inheritanceVersion: null,
    businessInheritance: { status: "COMPLETA", version: "H1-2026-11-09", pending: [] },
    editable: true,
    version: "v1",
    tools: [
      herramienta({ key: "pasar_a_una_persona", label: "Pasar a una persona", mandatory: true, selectable: false }),
      herramienta({ key: "agendar_cita", label: "Agendar cita" }),
    ],
    summary: { assigned: 0, inherited: 0, inheritedToReview: 0, assignedManually: 0, mandatory: 1, derived: 0 },
    categories: [{ key: "OTROS", label: "Otros", position: 1000, system: true }],
    governanceMode: modo,
    hiddenForInactiveModules: 0,
  };
}

// Lo que hoy recibe cualquier agente del negocio (LEGADO): mas que lo elegible.
const HOY: AgentAction[] = [
  { id: "pasar_a_una_persona", label: "Pasar a una persona", summary: "Pasa el chat", mandatory: true, derived: false },
  { id: "consultar_sedes", label: "Consultar sedes", summary: "Dice las sedes", mandatory: false, derived: false },
] as AgentAction[];

function pintar(modo: AgentTools["governanceMode"]) {
  return render(
    <NuevoAgente businessId="b1" businessName="Alfa" actions={HOY} herramientas={vista(modo)} canalInicial="META" />,
  );
}

describe("el alta de un agente", () => {
  it("en LEGADO ensena lo que recibira de verdad, no lo elegido, y no avisa", () => {
    pintar("LEGADO");
    expect(screen.getAllByText("Consultar sedes").length).toBeGreaterThan(0);
    expect(document.querySelector("[data-sin-herramientas]")).toBeNull();
  });

  it("en GOBERNADO ensena solo lo elegido y avisa si va a contestar solo sin herramientas", () => {
    pintar("GOBERNADO");
    expect(screen.queryByText("Consultar sedes")).toBeNull();
    const aviso = document.querySelector("[data-sin-herramientas]") as HTMLElement;
    expect(aviso.textContent).toMatch(/No se activa nada por ti/);

    // Elegir una herramienta quita el aviso; nada se eligio solo.
    fireEvent.click(screen.getByRole("checkbox", { name: /Agendar cita/ }));
    expect(document.querySelector("[data-sin-herramientas]")).toBeNull();

    // Sin respuesta automatica tampoco avisa.
    fireEvent.click(screen.getByRole("checkbox", { name: /Agendar cita/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Responder automaticamente/ }));
    expect(document.querySelector("[data-sin-herramientas]")).toBeNull();
  });
});
