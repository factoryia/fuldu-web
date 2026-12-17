import { OTROS } from "@/lib/herramientas-de-la-plataforma";
import type {
  AgentGovernanceMode,
  AgentToolCategory,
  AgentToolInheritanceStatus,
  AgentToolOmissionReason,
  BusinessAgentTool,
  BusinessAgentToolState,
  BusinessAgentToolWarning,
  BusinessAgentTools,
} from "@/types";

/**
 * Las reglas de la pestana "Herramientas de agentes" de la ficha de un negocio.
 *
 * Aqui solo hay como se nombra, como se agrupa y que se manda al guardar. Que
 * herramientas hay, su estado en el negocio y lo que se puede cambiar lo dice el
 * backend (`/api/platform/businesses/{id}/agent-tools`), que ademas vuelve a
 * comprobarlo todo: las reglas de aqui son para no ofrecer lo que va a rechazar.
 */


export const MODO_DE_GOBIERNO: Record<AgentGovernanceMode, { titulo: string; detalle: string }> = {
  LEGADO: {
    titulo: "Legado",
    detalle:
      "Sus agentes reciben las herramientas como hasta ahora. Lo que se decida aqui queda guardado y se aplicara " +
      "cuando el negocio pase a GOBERNADO.",
  },
  SOMBRA: {
    titulo: "Sombra",
    detalle:
      "Sus agentes reciben las herramientas como hasta ahora, y en cada turno se compara con lo que daria esta " +
      "configuracion.",
  },
  GOBERNADO: {
    titulo: "Gobernado",
    detalle:
      "Esta disponibilidad, junto con lo asignado a cada agente, decide lo que reciben sus agentes en cada " +
      "conversacion.",
  },
};

type Variante = "neutral" | "success" | "warning" | "danger";

export const HERENCIA: Record<AgentToolInheritanceStatus, { titulo: string; variante: Variante }> = {
  NO_APLICA: { titulo: "No aplica", variante: "neutral" },
  PENDIENTE: { titulo: "Pendiente", variante: "warning" },
  PARCIAL: { titulo: "Incompleta", variante: "warning" },
  COMPLETA: { titulo: "Preparada", variante: "success" },
};

export const AVISO_DEL_NEGOCIO: Record<BusinessAgentToolWarning, string> = {
  HEREDADA_SIN_MODULO: "Heredada, pero el negocio no tiene activo su modulo: conviene revisarla",
  HABILITADA_SIN_MODULO: "Habilitada sin su modulo activo",
  RETIRADA_DEL_CATALOGO: "Retirada del catalogo: no se cambia desde aqui",
  SIN_CLASE: "Su clase ya no existe en el codigo",
};

export const OMISION: Record<AgentToolOmissionReason, string> = {
  NO_ESTA_EN_EL_CODIGO: "No esta en el codigo",
  DEL_EQUIPO: "Es del asistente del equipo",
  RETIRADA: "Retirada del catalogo",
  SIN_PUBLICAR: "Sin publicar en el catalogo",
};

/** Lo que esta habilitado y se puede cambiar: el punto de partida de las casillas. */
export function seleccionGuardada(ficha: BusinessAgentTools): string[] {
  return ficha.tools.filter((h) => h.editable && h.enabled).map((h) => h.key);
}

/** Si la casilla de esta herramienta sale marcada: las que no se editan ensenan lo guardado. */
export function marcada(h: BusinessAgentTool, seleccion: readonly string[]): boolean {
  return h.editable ? seleccion.includes(h.key) : h.enabled;
}

/** Lo que va al backend: la seleccion (solo de las editables) y las obligatorias publicadas, que siempre van. */
export function cuerpoDeLaSeleccion(ficha: BusinessAgentTools, seleccion: readonly string[]): string[] {
  const editables = new Set(ficha.tools.filter((h) => h.editable).map((h) => h.key));
  const obligatorias = ficha.tools
    .filter((h) => h.mandatory && h.catalogStatus === "PUBLICADA")
    .map((h) => h.key);
  // Las ocultas por su modulo que estan habilitadas van tal cual: el guardado es
  // la lista entera y ocultarlas no puede deshabilitarlas.
  return [...new Set([...obligatorias, ...seleccion.filter((k) => editables.has(k)), ...(ficha.hiddenEnabled ?? [])])];
}

/** Las editables que estan habilitadas y la seleccion apaga: las que hay que confirmar. */
export function aDeshabilitar(ficha: BusinessAgentTools, seleccion: readonly string[]): BusinessAgentTool[] {
  return ficha.tools.filter((h) => h.editable && h.enabled && !seleccion.includes(h.key));
}

export function aHabilitar(ficha: BusinessAgentTools, seleccion: readonly string[]): BusinessAgentTool[] {
  return ficha.tools.filter((h) => h.editable && !h.enabled && seleccion.includes(h.key));
}

export function hayCambios(ficha: BusinessAgentTools, seleccion: readonly string[]): boolean {
  return aDeshabilitar(ficha, seleccion).length > 0 || aHabilitar(ficha, seleccion).length > 0;
}

export type Grupo<
  T extends { categories: string[] } = BusinessAgentTool,
  C extends { key: string; position: number } = AgentToolCategory,
> = { categoria: C; herramientas: T[] };

/**
 * Las herramientas por categoria, en el orden del catalogo. Una que esta en
 * varias sale en cada una y sigue siendo la misma (comparte la casilla); la que
 * no tiene ninguna conocida va a Otros. Los grupos vacios no salen.
 *
 * Lo usan la pestana de herramientas del negocio (fase 3) y las de cada agente
 * (fase 4): el mismo criterio en las dos.
 */
export function agrupar<T extends { categories: string[] }, C extends { key: string; position: number }>(
  herramientas: readonly T[],
  categorias: readonly C[],
): Grupo<T, C>[] {
  const conocidas = new Set(categorias.map((c) => c.key));
  const ordenadas = [...categorias].sort((a, b) => a.position - b.position);
  return ordenadas
    .map((categoria) => ({
      categoria,
      herramientas: herramientas.filter((h) => {
        if (h.categories.includes(categoria.key)) return true;
        return categoria.key === OTROS && !h.categories.some((c) => conocidas.has(c));
      }),
    }))
    .filter((g) => g.herramientas.length > 0);
}

export type Insignia = { clave: string; texto: string; variante: Variante };

/** Lo que dice cada estado en el negocio: uno por herramienta. */
export const ESTADO_EN_EL_NEGOCIO: Record<BusinessAgentToolState, { texto: string; variante: Variante }> = {
  OBLIGATORIA: { texto: "Siempre disponible", variante: "neutral" },
  HABILITADA: { texto: "Habilitada", variante: "success" },
  DESHABILITADA_POR_EL_SUPERADMIN: { texto: "Deshabilitada por el superadmin", variante: "danger" },
  NO_HABILITADA: { texto: "No habilitada", variante: "neutral" },
  PENDIENTE_DE_HERENCIA: { texto: "Pendiente de preparar la herencia", variante: "warning" },
  RETIRADA_DEL_CATALOGO: { texto: "Retirada del catalogo", variante: "danger" },
};

/**
 * Como se pinta una herramienta en el negocio: su estado y, si tiene fila
 * habilitada, si viene del sistema anterior. Sin cadenas de motivos.
 */
export function insignias(h: BusinessAgentTool): Insignia[] {
  const lista: Insignia[] = [{ clave: "estado", ...ESTADO_EN_EL_NEGOCIO[h.status] }];
  if (h.status === "HABILITADA" && h.origin === "HEREDADA") {
    lista.push({ clave: "origen", texto: "Conservada del sistema anterior", variante: "neutral" });
  }
  return lista;
}
