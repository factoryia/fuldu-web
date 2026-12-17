import { PRODUCT_MODULES } from "@/lib/modulos";
import type {
  AgentToolAssignmentMode,
  AgentToolCatalogItem,
  AgentToolStatus,
  AgentToolWarning,
  ProductModule,
} from "@/types";

/**
 * Las reglas de la pantalla del catalogo de herramientas de los agentes de
 * clientes (/superadmin/herramientas).
 *
 * Aqui solo hay como se nombra y como se filtra lo que manda el backend. Que
 * herramientas existen, su etiqueta, su descripcion, lo que piden y lo que se
 * decidio sobre ellas sale de `/api/platform/agent-tools`: no hay una lista de
 * herramientas escrita en el frontend. Y las reglas de verdad (que una del
 * equipo no se publica, que lo publicado no vuelve a "sin publicar") las vuelve
 * a aplicar el backend; las de aqui son para no ofrecer lo que va a rechazar.
 */

export const ESTADO: Record<AgentToolStatus, string> = {
  SIN_PUBLICAR: "Sin publicar",
  PUBLICADA: "Publicada",
  RETIRADA: "Retirada",
};

export const MODO: Record<AgentToolAssignmentMode, { titulo: string; detalle: string }> = {
  MANUAL: {
    titulo: "Manual",
    detalle: "Se le da o se le quita a cada agente.",
  },
  POR_CONFIGURACION_DEL_AGENTE: {
    titulo: "Por configuracion del agente",
    detalle: "La tiene el agente que tiene lo que necesita: datos que recopilar o documentos enviables.",
  },
};

export const AVISO: Record<AgentToolWarning, string> = {
  SIN_DECIDIR: "Nueva: nadie decidio si se publica",
  HUERFANA: "Su clase ya no existe en el codigo",
  DEL_EQUIPO_EN_EL_CATALOGO: "Es del equipo y tiene fila en el catalogo",
  SIN_CATEGORIA: "Sin categoria: se ensena en Otros",
  FUERA_DE_LA_CATEGORIA_DE_SU_MODULO: "No esta en la categoria del modulo que pide",
};

/** El nombre de un modulo como lo ve un superadministrador: el mismo de la ficha del negocio. */
export function nombreDelModulo(modulo: ProductModule): string {
  return PRODUCT_MODULES.find((m) => m.id === modulo)?.label ?? modulo;
}

export type Alcance = "CLIENTES" | "EQUIPO" | "HUERFANA";

export function alcanceDe(h: AgentToolCatalogItem): Alcance {
  if (!h.inCode) return "HUERFANA";
  return h.teamOnly ? "EQUIPO" : "CLIENTES";
}

export const ALCANCE: Record<Alcance, string> = {
  CLIENTES: "Agentes de clientes",
  EQUIPO: "Solo equipo",
  HUERFANA: "Huerfana",
};

/** La categoria del sistema: donde se ensena lo que no tiene ninguna. */
export const OTROS = "OTROS";

/** Si esta herramienta se ensena en esa categoria: la tiene, o es Otros y no tiene ninguna. */
export function enCategoria(h: AgentToolCatalogItem, categoria: string): boolean {
  if (h.categories.includes(categoria)) return true;
  return categoria === OTROS && h.publishable && h.categories.length === 0;
}

export type FiltroDeEstado = "TODOS" | AgentToolStatus | "EQUIPO";

export function filtrar(
  herramientas: readonly AgentToolCatalogItem[],
  categoria: string,
  estado: FiltroDeEstado,
): AgentToolCatalogItem[] {
  return herramientas.filter((h) => {
    if (categoria !== "TODAS" && !enCategoria(h, categoria)) return false;
    if (estado === "TODOS") return true;
    if (estado === "EQUIPO") return h.teamOnly;
    return h.status === estado;
  });
}

/**
 * A que estados puede pasar desde el que tiene. Lo publicado no vuelve a "sin
 * publicar": se retira, y se deshace publicandolo otra vez. Una obligatoria
 * (pasar_a_una_persona) solo puede estar publicada. El backend lo vuelve a
 * comprobar.
 */
export function estadosPosibles(actual: AgentToolStatus | null, obligatoria = false): AgentToolStatus[] {
  if (obligatoria) return ["PUBLICADA"];
  if (actual === "PUBLICADA" || actual === "RETIRADA") return ["PUBLICADA", "RETIRADA"];
  return ["SIN_PUBLICAR", "PUBLICADA"];
}

/** Si lo que hay en el modal es distinto de lo guardado. Las categorias, sin importar el orden. */
export function hayCambios(
  h: AgentToolCatalogItem,
  borrador: { status: AgentToolStatus; categories: readonly string[] },
): boolean {
  if (h.status !== borrador.status) return true;
  const antes = [...h.categories].sort().join(",");
  const despues = [...borrador.categories].sort().join(",");
  return antes !== despues;
}

/** Cuantas hay de cada clase, para el resumen de arriba. */
export function conteo(herramientas: readonly AgentToolCatalogItem[]) {
  return {
    publicadas: herramientas.filter((h) => h.status === "PUBLICADA").length,
    sinPublicar: herramientas.filter((h) => h.publishable && h.status === "SIN_PUBLICAR").length,
    retiradas: herramientas.filter((h) => h.status === "RETIRADA").length,
    delEquipo: herramientas.filter((h) => h.teamOnly).length,
    conAvisos: herramientas.filter((h) => h.warnings.length > 0).length,
  };
}
