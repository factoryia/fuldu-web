import { describe, expect, it } from "vitest";

import { describir, etiquetaDeAccion, etiquetaDeEntidad } from "@/lib/audit";
import {
  aDeshabilitar,
  aHabilitar,
  agrupar,
  cuerpoDeLaSeleccion,
  hayCambios,
  insignias,
  marcada,
  seleccionGuardada,
} from "@/lib/herramientas-del-negocio";
import type { AgentToolCategory, AuditEvent, BusinessAgentTool, BusinessAgentTools } from "@/types";

function h(extra: Partial<BusinessAgentTool> & { key: string }): BusinessAgentTool {
  return {
    label: extra.key,
    description: "",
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

const PASAR = h({ key: "pasar_a_una_persona", categories: ["CHATS"], mandatory: true, editable: false });
const SEDES = h({ key: "consultar_sedes", label: "Consultar sedes", categories: ["SEDES"],
  requiredModules: ["BRANCHES"], missingModules: ["BRANCHES"], warnings: ["HEREDADA_SIN_MODULO"] });
const RESERVAR = h({ key: "reservar_mesa", categories: ["RESERVAS", "EVENTOS"] });
const NUEVA = h({ key: "herramienta_nueva", configured: false, enabled: false, origin: null });
const APAGADA = h({ key: "registrar_pqrs", categories: ["CHATS"], enabled: false, origin: "PLATAFORMA" });
const RETIRADA = h({ key: "simular_plan_empresa", categories: ["OTROS"], catalogStatus: "RETIRADA", editable: false,
  warnings: ["RETIRADA_DEL_CATALOGO"] });
const HUERFANA_DE_CATEGORIA = h({ key: "rara", categories: ["BORRADA"] });

const CATEGORIAS: AgentToolCategory[] = [
  { key: "OTROS", label: "Otros", position: 1000, productModule: null, system: true },
  { key: "SEDES", label: "Sedes", position: 80, productModule: "BRANCHES", system: false },
  { key: "CHATS", label: "Chats", position: 10, productModule: null, system: false },
  { key: "RESERVAS", label: "Reservas", position: 60, productModule: "RESERVATIONS", system: false },
  { key: "EVENTOS", label: "Eventos", position: 70, productModule: "EVENTS", system: false },
  { key: "TIENDA", label: "Tienda", position: 30, productModule: "CATALOG", system: false },
];

function ficha(tools: BusinessAgentTool[]): BusinessAgentTools {
  return {
    businessId: "b1",
    businessName: "Alfa",
    activeModules: [],
    mode: "LEGADO",
    modeExplicit: false,
    inheritance: { status: "COMPLETA", version: "H1-2026-11-09", pending: [] },
    editable: true,
    version: "v1",
    tools,
    summary: { enabled: 0, disabled: 0, notConfigured: 0, inherited: 0, inheritedToReview: 0, mandatory: 0 },
    hiddenForInactiveModules: 0,
    hiddenEnabled: [],
  };
}

const F = ficha([PASAR, SEDES, RESERVAR, NUEVA, APAGADA, RETIRADA]);

describe("las reglas de la pestana Herramientas de agentes", () => {
  it("al guardar devuelve tal cual las ocultas por su modulo que estan habilitadas: ocultarlas no las apaga", () => {
    const f = { ...ficha([PASAR, RESERVAR]), hiddenEnabled: ["registrar_pqrs"] };
    expect(cuerpoDeLaSeleccion(f, ["reservar_mesa"]).sort()).toEqual(
      ["pasar_a_una_persona", "registrar_pqrs", "reservar_mesa"],
    );
  });

  it("las casillas parten de lo habilitado que se puede cambiar; las demas ensenan lo guardado", () => {
    expect(seleccionGuardada(F)).toEqual(["consultar_sedes", "reservar_mesa"]);
    expect(marcada(PASAR, [])).toBe(true);
    expect(marcada(RETIRADA, [])).toBe(true);
    expect(marcada(APAGADA, ["registrar_pqrs"])).toBe(true);
  });

  it("al guardar siempre van las obligatorias y nunca una que no se puede cambiar", () => {
    expect(cuerpoDeLaSeleccion(F, ["reservar_mesa", "simular_plan_empresa", "reservar_mesa"])).toEqual([
      "pasar_a_una_persona",
      "reservar_mesa",
    ]);
  });

  it("sabe que se apaga, que se enciende y si hay algo que guardar", () => {
    const seleccion = ["reservar_mesa", "registrar_pqrs"];
    expect(aDeshabilitar(F, seleccion).map((t) => t.key)).toEqual(["consultar_sedes"]);
    expect(aHabilitar(F, seleccion).map((t) => t.key)).toEqual(["registrar_pqrs"]);
    expect(hayCambios(F, seleccion)).toBe(true);
    expect(hayCambios(F, ["reservar_mesa", "consultar_sedes"])).toBe(false);
    // Una que no se puede cambiar no cuenta como cambio aunque llegue en la seleccion.
    expect(hayCambios(F, ["reservar_mesa", "consultar_sedes", "simular_plan_empresa"])).toBe(false);
  });

  it("agrupa en el orden del catalogo: una con varias categorias sale en cada una y Otros recoge lo demas", () => {
    const grupos = agrupar([PASAR, SEDES, RESERVAR, NUEVA, RETIRADA, HUERFANA_DE_CATEGORIA], CATEGORIAS);
    expect(grupos.map((g) => g.categoria.key)).toEqual(["CHATS", "RESERVAS", "EVENTOS", "SEDES", "OTROS"]);
    expect(grupos.find((g) => g.categoria.key === "RESERVAS")!.herramientas).toContain(RESERVAR);
    expect(grupos.find((g) => g.categoria.key === "EVENTOS")!.herramientas).toContain(RESERVAR);
    expect(grupos.find((g) => g.categoria.key === "OTROS")!.herramientas.map((t) => t.key)).toEqual([
      "herramienta_nueva",
      "simular_plan_empresa",
      "rara",
    ]);
  });

  it("pinta un estado por herramienta: lo que dice el backend, sin mezclar motivos", () => {
    const textos = (t: BusinessAgentTool) => insignias(t).map((i) => i.texto);
    expect(textos(PASAR)).toEqual(["Siempre disponible"]);
    expect(textos(NUEVA)).toEqual(["No habilitada"]);
    expect(textos(APAGADA)).toEqual(["Deshabilitada por el superadmin"]);
    expect(textos(SEDES)).toEqual(["Habilitada", "Conservada del sistema anterior"]);
    expect(textos(RETIRADA)).toEqual(["Retirada del catalogo"]);
    // Sin la herencia preparada, sin fila es pendiente: nunca "deshabilitada".
    expect(textos(h({ key: "z", configured: false, enabled: false, origin: null, status: "PENDIENTE_DE_HERENCIA" })))
      .toEqual(["Pendiente de preparar la herencia"]);
    // Una obligatoria sin fila esta siempre disponible.
    expect(textos(h({ key: "y", mandatory: true, configured: false, origin: null }))).toEqual(["Siempre disponible"]);
  });
});

describe("los cambios de herramientas de agentes en el registro del negocio", () => {
  function evento(action: string, summary: string): AuditEvent {
    return {
      id: "e1",
      action,
      module: "AGENTES",
      actorType: "USUARIO",
      actorUserId: "u1",
      actorName: "Raiz",
      actorEmail: "raiz@mezzi.app",
      actorRef: null,
      entityType: "AGENT_TOOL",
      entityId: "t1",
      summary,
      ip: null,
      userAgent: null,
      occurredAt: "2026-11-09T15:00:00Z",
    };
  }

  it("cada accion tiene su nombre, y no el del enum en crudo", () => {
    for (const accion of ["AGENT_TOOLS_BUSINESS_CHANGED", "AGENT_TOOLS_INHERITANCE_PREPARED"]) {
      expect(etiquetaDeAccion(accion)).not.toBe(accion);
      expect(etiquetaDeAccion(accion)).not.toContain("AGENT_TOOLS");
    }
    expect(etiquetaDeEntidad("AGENT_TOOL")).toBe("Herramienta de agentes");
  });

  it("la frase dice que herramienta cambio y como", () => {
    const frase = describir(
      evento(
        "AGENT_TOOLS_BUSINESS_CHANGED",
        "consultar_sedes (Consultar sedes): habilitada -> deshabilitada; origen HEREDADA -> PLATAFORMA",
      ),
    );
    expect(frase).toContain("consultar_sedes (Consultar sedes)");
    expect(frase).toContain("de habilitada a deshabilitada");
    expect(frase).toContain("agentes de clientes");
  });
});
