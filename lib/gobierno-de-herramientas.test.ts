import { describe, expect, it } from "vitest";

import { describir, etiquetaDeAccion } from "@/lib/audit";
import {
  AVISO_GOBERNADO,
  BOTON_DE_TRANSICION,
  ESTADO_DE_DIFERENCIA,
  EXCLUSION,
  MODO,
  MODULO,
  PASO,
  REQUISITO,
  claveDe,
  consecuencia,
  diasQueFaltan,
  elegiblesPara,
  ladoGobernado,
  ladoLegado,
  ordenar,
  tecnicasEntre,
} from "@/lib/gobierno-de-herramientas";
import type { AuditEvent, GovernanceBusinessRow, ShadowDifference } from "@/types";

function diferencia(extra: Partial<ShadowDifference> & { clave: string }): ShadowDifference {
  return {
    agentId: "a1",
    agente: "Ana",
    etiqueta: extra.clave,
    tipo: "FALTARIA_EN_GOBERNADO",
    motivo: "NO_ASIGNADA",
    tecnica: false,
    primeraVez: "2026-11-10T10:00:00Z",
    ultimaVez: "2026-11-10T10:00:00Z",
    veces: 1,
    estado: "PENDIENTE",
    reconocidaEn: null,
    reconocidaPor: null,
    entregaLegado: true,
    entregariaGobernado: false,
    reconocible: true,
    motivoReconocido: null,
    nota: null,
    ...extra,
  };
}

function negocio(extra: Partial<GovernanceBusinessRow> & { businessId: string }): GovernanceBusinessRow {
  return {
    nombre: extra.businessId,
    modo: "LEGADO",
    conFila: false,
    herenciaDelNegocio: "PENDIENTE",
    agentes: { total: 1, completos: 0, nuevos: 0, pendientes: 1, incompletos: 0, sinMarca: 1 },
    bloqueos: 0,
    inconsistencias: 0,
    diferenciasTecnicas: 0,
    excepcionesPendientes: 0,
    listoParaGobernado: false,
    siguiente: "HERENCIA_DEL_NEGOCIO",
    error: null,
    ...extra,
  };
}

describe("los textos del gobierno de herramientas", () => {
  it("cada modo, requisito, exclusion y estado de modulo tiene su texto, sin tildes", () => {
    const textos = [
      ...Object.values(MODO).flatMap((m) => [m.titulo, m.detalle]),
      ...Object.values(REQUISITO),
      ...Object.values(EXCLUSION),
      ...Object.values(MODULO),
      ...Object.values(PASO).flatMap((p) => [p.titulo, p.detalle]),
      AVISO_GOBERNADO,
    ];
    expect(Object.keys(REQUISITO)).toHaveLength(10);
    expect(Object.keys(EXCLUSION)).toHaveLength(11);
    for (const t of textos) {
      expect(t.trim()).not.toBe("");
      expect(t).not.toMatch(/[áéíóúñÁÉÍÓÚÑ]/);
    }
  });

  it("cada diferencia dice que hace cada lado, y las tecnicas no se aceptan", () => {
    expect(ladoLegado({ entregaLegado: true })).toBe("La recibe");
    expect(ladoLegado({ entregaLegado: false })).toBe("No la recibe");
    expect(ladoGobernado({ entregariaGobernado: true })).toBe("La recibiria");
    expect(ladoGobernado({ entregariaGobernado: false })).toBe("No la recibiria");
    const base = { reconocible: true } as ShadowDifference;
    const tecnica = { reconocible: false } as ShadowDifference;
    expect(tecnicasEntre([base, tecnica, base])).toEqual([tecnica]);
    expect(tecnicasEntre([base])).toEqual([]);
  });

  it("la confirmacion dice que les pasa a los agentes desde el turno siguiente", () => {
    expect(consecuencia("LEGADO", "SOMBRA")).toContain("siguen recibiendo exactamente lo de siempre");
    expect(consecuencia("SOMBRA", "GOBERNADO")).toContain("solo lo que tiene asignado");
    expect(consecuencia("GOBERNADO", "LEGADO")).toContain("No se borra ninguna asignacion");
    expect(consecuencia("SOMBRA", "LEGADO")).toContain("empiezan de cero");
    expect(BOTON_DE_TRANSICION.GOBERNADO).toBe("Activar GOBERNADO");
  });

  it("las diferencias: tecnicas pendientes primero, despues las de decision, al final las reconocidas", () => {
    const lista = ordenar([
      diferencia({ clave: "c", estado: "ESPERADA" }),
      diferencia({ clave: "b" }),
      diferencia({ clave: "a", tecnica: true, tipo: "SOBRARIA_EN_GOBERNADO", motivo: null }),
    ]);
    expect(lista.map((d) => d.clave)).toEqual(["a", "b", "c"]);
    expect(claveDe(lista[0])).toBe("a1|a|SOBRARIA_EN_GOBERNADO");
    expect(ESTADO_DE_DIFERENCIA.CORREGIDA.titulo).toBe("Corregida");
  });

  it("solo entran al lote los negocios a los que les toca ese paso y que se pudieron leer", () => {
    const negocios = [
      negocio({ businessId: "n1" }),
      negocio({ businessId: "n2", siguiente: "PASAR_A_SOMBRA" }),
      negocio({ businessId: "n3", error: "no se pudo", siguiente: "HERENCIA_DEL_NEGOCIO" }),
      negocio({ businessId: "n4", modo: "SOMBRA", siguiente: null }),
    ];
    expect(elegiblesPara("HERENCIA_DEL_NEGOCIO", negocios).map((n) => n.businessId)).toEqual(["n1"]);
    expect(elegiblesPara("PASAR_A_SOMBRA", negocios).map((n) => n.businessId)).toEqual(["n2"]);
    expect(elegiblesPara("HERENCIA_DE_LOS_AGENTES", negocios)).toEqual([]);
    expect(diasQueFaltan(3, 7)).toBe(4);
    expect(diasQueFaltan(9, 7)).toBe(0);
  });
});

describe("las acciones del gobierno en la bitacora", () => {
  function evento(action: string, summary: string): AuditEvent {
    return {
      id: "e1", action, module: "AGENTES", actorType: "USUARIO", actorUserId: "u1", actorName: "Raiz",
      actorEmail: "r@mezzi.app", actorRef: null, entityType: "BUSINESS", entityId: "b1", summary, ip: null,
      userAgent: null, occurredAt: "2026-11-10T15:00:00Z",
    };
  }

  it("cada accion nueva tiene su nombre y su frase", () => {
    for (const a of ["AGENT_TOOLS_MODE_CHANGED", "AGENT_TOOL_MODULE_EXCEPTION_APPROVED",
      "AGENT_TOOL_MODULE_EXCEPTION_REVOKED", "AGENT_TOOLS_SHADOW_ACKNOWLEDGED", "AGENT_TOOLS_PREPARATION_COMPLETED",
      "AGENT_TOOLS_AGENT_REGISTERED_AS_NEW"]) {
      expect(etiquetaDeAccion(a)).not.toBe(a);
    }
    expect(describir(evento("AGENT_TOOLS_MODE_CHANGED", "modo de gobierno de herramientas: LEGADO -> SOMBRA")))
      .toContain("modo de gobierno");
    expect(describir(evento("AGENT_TOOL_MODULE_EXCEPTION_APPROVED",
      "agente 'Ana'; registrar_pqrs (Registrar PQRS): se conserva sin el modulo [PQRS]"))).toContain("agente 'Ana'");
  });
});
