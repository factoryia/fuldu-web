import { describe, expect, it } from "vitest";

import { accionesDeLaSeleccion, accionesVisibles, guiaParaIaExterna } from "@/lib/agente-acciones";
import { describir, etiquetaDeAccion } from "@/lib/audit";
import {
  AVISO_DE_TRANSICION_AGENTES,
  diferencias,
  hayCambios,
  heredadasQueSeRetiran,
  insignias,
  marcada,
  ocultasPorModulo,
  sePuedeTocar,
  seleccionGuardada,
} from "@/lib/herramientas-del-agente";
import type { AgentToolItem, AgentTools, AuditEvent } from "@/types";

function herramienta(extra: Partial<AgentToolItem> & { key: string }): AgentToolItem {
  return {
    label: extra.key,
    description: `lo que hace ${extra.key}`,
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

const PASAR = herramienta({ key: "pasar_a_una_persona", label: "Pasar a una persona", mandatory: true,
  selectable: false, restrictions: ["OBLIGATORIA"] });
const ANOTAR = herramienta({ key: "anotar_dato", label: "Anotar dato", derived: true,
  assignmentMode: "POR_CONFIGURACION_DEL_AGENTE", selectable: false, restrictions: ["DERIVADA"],
  activeByConfiguration: false });
const HEREDADA = herramienta({ key: "reservar_mesa", assigned: true, origin: "HEREDADA", selectable: false,
  removable: true, reviewable: true });
const REVISADA = herramienta({ key: "mostrar_evento", assigned: true, origin: "HEREDADA", selectable: false,
  removable: true, reviewedAt: "2026-11-10T15:00:00Z" });
const ASIGNADA = herramienta({ key: "agendar_cita", assigned: true, origin: "ASIGNADA", selectable: false,
  removable: true });
const LIBRE = herramienta({ key: "consultar_sedes", missingModules: [] });
const DESHABILITADA = herramienta({ key: "registrar_pqrs", selectable: false,
  business: { configured: true, enabled: false, origin: "PLATAFORMA" }, restrictions: ["DESHABILITADA_EN_EL_NEGOCIO"] });

function vista(tools: AgentToolItem[]): AgentTools {
  return {
    businessId: "b1",
    agentId: "a1",
    agentName: "Ana",
    inheritance: "COMPLETA",
    inheritanceVersion: "A1-2026-11-09",
    businessInheritance: { status: "COMPLETA", version: "H1-2026-11-09", pending: [] },
    editable: true,
    version: "v1",
    tools,
    summary: { assigned: 3, inherited: 2, inheritedToReview: 1, assignedManually: 1, mandatory: 1, derived: 1 },
    categories: [{ key: "OTROS", label: "Otros", position: 1000, system: true }],
    governanceMode: "LEGADO",
    hiddenForInactiveModules: 0,
  };
}

const V = vista([PASAR, ANOTAR, HEREDADA, REVISADA, ASIGNADA, LIBRE, DESHABILITADA]);

describe("las reglas de las herramientas de cada agente", () => {
  it("el aviso de LEGADO dice que la atencion sigue con el sistema anterior y que no se retiro nada", () => {
    expect(AVISO_DE_TRANSICION_AGENTES).toContain("continuan utilizando las herramientas del sistema anterior");
    expect(AVISO_DE_TRANSICION_AGENTES).toContain("no se ha retirado ninguna herramienta");
    expect(AVISO_DE_TRANSICION_AGENTES).not.toMatch(/[áéíóúñ]/);
  });

  it("las casillas parten de lo asignado; la obligatoria siempre, la derivada segun su configuracion", () => {
    const seleccion = seleccionGuardada(V);
    expect([...seleccion].sort()).toEqual(["agendar_cita", "mostrar_evento", "reservar_mesa"]);
    expect(marcada(PASAR, seleccion)).toBe(true);
    expect(marcada(ANOTAR, seleccion)).toBe(false);
    expect(marcada({ ...ANOTAR, activeByConfiguration: true }, seleccion)).toBe(true);
    expect(sePuedeTocar(PASAR)).toBe(false);
    expect(sePuedeTocar(ANOTAR)).toBe(false);
    expect(sePuedeTocar(LIBRE)).toBe(true);
    expect(sePuedeTocar(HEREDADA)).toBe(true);
    expect(sePuedeTocar(DESHABILITADA)).toBe(false);
  });

  it("manda solo las diferencias, y nunca lo que el backend no deja", () => {
    const seleccion = new Set(["agendar_cita", "mostrar_evento", "consultar_sedes", "registrar_pqrs",
      "pasar_a_una_persona"]);
    const revisar = new Set(["mostrar_evento", "reservar_mesa", "agendar_cita"]);

    const c = diferencias(V, seleccion, revisar);

    expect(c).toEqual({ version: "v1", agregar: ["consultar_sedes"], quitar: ["reservar_mesa"], marcarRevisadas: [] });
    expect(hayCambios(c)).toBe(true);
    expect(heredadasQueSeRetiran(V, c).map((h) => h.key)).toEqual(["reservar_mesa"]);
    expect(hayCambios(diferencias(V, seleccionGuardada(V), new Set()))).toBe(false);
    // Revisar una heredada sin revisar que se conserva.
    expect(diferencias(V, seleccionGuardada(V), new Set(["reservar_mesa"])).marcarRevisadas).toEqual(["reservar_mesa"]);
  });

  it("pinta un estado por herramienta, sin cadenas de motivos", () => {
    const textos = (h: AgentToolItem) => insignias(h).map((i) => i.texto);
    expect(textos(PASAR)).toEqual(["Siempre disponible"]);
    expect(textos(ANOTAR)).toEqual(["Se activa con la configuracion del agente", "Inactiva"]);
    expect(textos(HEREDADA)).toEqual(["Conservada del sistema anterior"]);
    expect(textos(REVISADA)).toEqual(["Conservada del sistema anterior", "Revisada"]);
    expect(textos(ASIGNADA)).toEqual(["Seleccionada para este agente"]);
    expect(textos(DESHABILITADA)).toEqual(["Deshabilitada por el superadmin"]);
    expect(textos(LIBRE)).toEqual(["Disponible para asignacion"]);
    expect(textos(herramienta({ key: "x", status: "PENDIENTE_DE_HERENCIA" }))).toEqual(["Pendiente de preparar la herencia"]);
    expect(textos(herramienta({ key: "x", status: "EXCEPCION_DE_MODULO" }))).toEqual(["Se conserva sin su modulo (excepcion)"]);
  });

  it("dice cuantas no se ensenan por su modulo, sin inventar cifras", () => {
    expect(ocultasPorModulo(0)).toBeNull();
    expect(ocultasPorModulo(1)).toBe("1 herramienta de un modulo que este negocio no tiene activo no se muestra.");
    expect(ocultasPorModulo(3)).toBe("3 herramientas de modulos que este negocio no tiene activos no se muestran.");
  });
});

describe("las acciones de un agente sin copia local", () => {
  it("las del negocio salen con la etiqueta del backend, todas, sin esconder ninguna", () => {
    const acciones = accionesVisibles([
      { id: "consultar_sedes", summary: "Dice que sede queda cerca.", label: "Consultar sedes", mandatory: false, derived: false },
      { id: "preparar_pedido", summary: "Arma el pedido.", label: "Preparar pedido", mandatory: false, derived: false },
      { id: "anotar_dato", summary: "Guarda un dato.", label: "Anotar dato", mandatory: false, derived: true },
    ]);
    expect(acciones.map((a) => a.titulo)).toEqual(["Consultar sedes", "Preparar pedido", "Anotar dato"]);
    expect(acciones[2].para).toContain("Depende de la configuracion del agente");
  });

  it("las de un agente nuevo: la obligatoria, las elegidas y las de la configuracion", () => {
    const acciones = accionesDeLaSeleccion(V, new Set(["consultar_sedes"]));
    expect(acciones.map((a) => a.id)).toEqual(["pasar_a_una_persona", "anotar_dato", "consultar_sedes"]);
    expect(guiaParaIaExterna("Alfa", acciones)).toContain("- Pasar a una persona:");
  });
});

describe("los cambios de herramientas de un agente en el registro", () => {
  function evento(action: string, summary: string): AuditEvent {
    return {
      id: "e1", action, module: "AGENTES", actorType: "USUARIO", actorUserId: "u1", actorName: "Dueno",
      actorEmail: "d@a.co", actorRef: null, entityType: "AI_AGENT", entityId: "a1", summary, ip: null,
      userAgent: null, occurredAt: "2026-11-10T15:00:00Z",
    };
  }

  it("cada accion tiene su nombre y la frase dice que herramienta y a que agente", () => {
    for (const a of ["AGENT_TOOL_ASSIGNED", "AGENT_TOOL_REMOVED", "AGENT_TOOL_REVIEWED", "AGENT_TOOLS_INHERITED"]) {
      expect(etiquetaDeAccion(a)).not.toBe(a);
    }
    const frase = describir(evento("AGENT_TOOL_REMOVED",
      "agente 'Ana'; reservar_mesa (Reservar mesa): asignada -> sin asignar; origen HEREDADA -> ninguno"));
    expect(frase).toContain("reservar_mesa (Reservar mesa)");
    expect(frase).toContain("agente 'Ana'");
  });
});
