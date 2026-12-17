import type {
  AgentToolState,
  AgentInheritanceBlockReason,
  AgentInheritanceResultKind,
  AgentInheritanceStatus,
  AgentToolItem,
  AgentToolRestriction,
  AgentTools,
  AgentToolsChange,
} from "@/types";

/**
 * Las reglas de las herramientas de cada agente en la pantalla (gobierno de
 * herramientas, fase 4): en /agentes (alta y edicion) y en la ficha del negocio
 * de la plataforma.
 *
 * Aqui solo hay como se nombra, que casilla sale marcada y que diferencias se
 * mandan. Que herramientas hay, cuales se pueden elegir y por que no las demas
 * lo dice el backend (`.../agents/{id}/tools`), que ademas vuelve a comprobarlo
 * todo: no hay una lista de herramientas escrita en el frontend.
 */

/**
 * Lo que pasa hoy con los agentes en cada modo que todavia no es GOBERNADO
 * (sin tildes por la convencion del repositorio). Lo primero que se lee: que la
 * atencion sigue con el sistema anterior y que no se retiro nada.
 */
export const AVISO_POR_MODO = {
  LEGADO: {
    titulo: "Modo LEGADO: sistema anterior de herramientas",
    texto:
      "Los agentes de este negocio continuan utilizando las herramientas del sistema anterior. Las nuevas " +
      "asignaciones todavia no modifican la atencion: no se ha retirado ninguna herramienta.",
  },
  SOMBRA: {
    titulo: "Modo SOMBRA: sistema anterior, comparando",
    texto:
      "Los agentes siguen recibiendo las herramientas del sistema anterior. En cada conversacion se compara con " +
      "esta configuracion; las diferencias no cambian la atencion.",
  },
} as const;

/** Cuando falta preparar la herencia: lo que hay que hacer antes de administrar herramientas aqui. */
export const AVISO_DE_HERENCIA_PENDIENTE =
  "Herencia pendiente: la plataforma tiene que preparar la herencia antes de administrar estas herramientas con " +
  "el nuevo sistema.";

/** El aviso de LEGADO, tal cual. */
export const AVISO_DE_TRANSICION_AGENTES = AVISO_POR_MODO.LEGADO.texto;

type Variante = "neutral" | "success" | "warning" | "danger";

export const SITUACION: Record<AgentInheritanceStatus, { titulo: string; detalle: string; variante: Variante }> = {
  PENDIENTE: {
    titulo: "Herencia pendiente",
    detalle:
      "Es de antes del gobierno de herramientas y todavia recibe sus herramientas por el mecanismo anterior. La " +
      "plataforma tiene que preparar su herencia antes de cambiarlas aqui.",
    variante: "warning",
  },
  INCOMPLETA: {
    titulo: "Herencia incompleta",
    detalle: "Su herencia quedo a medias. La plataforma tiene que volver a prepararla antes de cambiarlas aqui.",
    variante: "warning",
  },
  COMPLETA: {
    titulo: "Herencia preparada",
    detalle: "Conserva como heredadas las herramientas que tenia antes del gobierno de herramientas.",
    variante: "success",
  },
  NUEVO: {
    titulo: "Agente nuevo",
    detalle: "Se creo con el gobierno nuevo: solo tiene las herramientas que se le eligieron.",
    variante: "neutral",
  },
  NO_APLICA: {
    titulo: "Sin herencia",
    detalle: "Su negocio se creo con el gobierno de herramientas: no hay herencia que preparar.",
    variante: "neutral",
  },
};

export const RESTRICCION: Record<AgentToolRestriction, string> = {
  OBLIGATORIA: "La tiene todo agente: no se elige ni se quita",
  DERIVADA: "Sale de la configuracion del agente: no se elige a mano",
  SIN_CLASE: "Su clase ya no existe en el codigo",
  NO_PUBLICADA: "No esta publicada en el catalogo",
  SIN_DISPONIBILIDAD_EN_EL_NEGOCIO: "No habilitada para este negocio",
  DISPONIBILIDAD_PENDIENTE_DE_HERENCIA: "Pendiente de preparar la herencia del negocio",
  DESHABILITADA_EN_EL_NEGOCIO: "Deshabilitada para este negocio",
  SIN_MODULO: "El negocio no tiene encendido el modulo que necesita",
  HERENCIA_DEL_AGENTE_PENDIENTE: "El agente espera su herencia",
};

export const BLOQUEO: Record<AgentInheritanceBlockReason, string> = {
  NO_ESTA_EN_EL_CODIGO: "No esta en el codigo",
  DEL_EQUIPO: "Ahora es del asistente del equipo",
  NO_ES_MANUAL: "Ya no se asigna a mano",
  OBLIGATORIA: "Ahora es obligatoria",
  RETIRADA: "Retirada del catalogo",
  SIN_PUBLICAR: "Sin publicar en el catalogo",
  SIN_FILA_EN_EL_NEGOCIO: "El negocio no tiene su disponibilidad",
};

export const RESULTADO: Record<AgentInheritanceResultKind, string> = {
  COMPLETADA: "Herencia completada",
  YA_ESTABA: "Ya la tenia",
  NUEVO: "Agente nuevo: no hereda",
  NO_APLICA: "No aplica",
  NO_EXISTE: "Ya no existe",
  FALLO: "Fallo: se puede volver a intentar",
};

/** Las derivadas dicen de donde salen, porque no se eligen. */
const DE_DONDE_SALE: Record<string, string> = {
  anotar_dato: "Se activa con los datos que el agente tiene que recopilar (Seguimiento > Datos).",
  enviar_documento: "Se activa con los documentos enviables que usa el agente (Conocimiento).",
};

export function deDondeSale(h: AgentToolItem): string {
  return DE_DONDE_SALE[h.key] ?? "Se activa con la configuracion del agente.";
}

/** Si la casilla se puede tocar: ni la obligatoria ni las derivadas, y solo lo que el backend deja. */
export function sePuedeTocar(h: AgentToolItem): boolean {
  if (h.mandatory || h.derived) return false;
  return h.assigned ? h.removable : h.selectable;
}

/** Las asignadas de verdad: el punto de partida de las casillas. */
export function seleccionGuardada(vista: AgentTools): Set<string> {
  return new Set(vista.tools.filter((h) => h.assigned).map((h) => h.key));
}

/** Si la casilla sale marcada: la obligatoria siempre, las derivadas segun su configuracion. */
export function marcada(h: AgentToolItem, seleccion: ReadonlySet<string>): boolean {
  if (h.mandatory) return true;
  if (h.derived) return h.activeByConfiguration === true;
  return seleccion.has(h.key);
}

/**
 * Las diferencias contra lo guardado: lo que no cambia no se manda. Un
 * PUT con la lista entera borraria las heredadas por un error de la pantalla.
 */
export function diferencias(
  vista: AgentTools,
  seleccion: ReadonlySet<string>,
  revisar: ReadonlySet<string>,
): AgentToolsChange {
  const asignadas = seleccionGuardada(vista);
  const porClave = new Map(vista.tools.map((h) => [h.key, h]));
  const agregar = [...seleccion].filter((k) => !asignadas.has(k) && porClave.get(k)?.selectable).sort();
  const quitar = [...asignadas].filter((k) => !seleccion.has(k) && porClave.get(k)?.removable).sort();
  const marcarRevisadas = [...revisar]
    .filter((k) => seleccion.has(k) && porClave.get(k)?.reviewable)
    .sort();
  return { version: vista.version, agregar, quitar, marcarRevisadas };
}

export function hayCambios(c: AgentToolsChange): boolean {
  return c.agregar.length + c.quitar.length + c.marcarRevisadas.length > 0;
}

/** Las heredadas que se retiran: piden confirmacion, son capacidades que el agente ya tenia. */
export function heredadasQueSeRetiran(vista: AgentTools, c: AgentToolsChange): AgentToolItem[] {
  return vista.tools.filter((h) => c.quitar.includes(h.key) && h.origin === "HEREDADA");
}

export type Insignia = { clave: string; texto: string; variante: Variante };

/**
 * Lo que dice cada estado. Uno por herramienta: no se mezclan motivos de
 * niveles distintos (negocio, modulo, herencia) en una cadena.
 */
export const ESTADO: Record<AgentToolState, { texto: string; variante: Variante }> = {
  OBLIGATORIA: { texto: "Siempre disponible", variante: "neutral" },
  DERIVADA: { texto: "Se activa con la configuracion del agente", variante: "neutral" },
  ASIGNADA: { texto: "Seleccionada para este agente", variante: "success" },
  HEREDADA: { texto: "Conservada del sistema anterior", variante: "neutral" },
  EXCEPCION_DE_MODULO: { texto: "Se conserva sin su modulo (excepcion)", variante: "warning" },
  DISPONIBLE: { texto: "Disponible para asignacion", variante: "neutral" },
  DESHABILITADA_POR_EL_SUPERADMIN: { texto: "Deshabilitada por el superadmin", variante: "danger" },
  NO_HABILITADA_EN_EL_NEGOCIO: { texto: "No habilitada para este negocio", variante: "neutral" },
  PENDIENTE_DE_HERENCIA: { texto: "Pendiente de preparar la herencia", variante: "warning" },
  RETIRADA_DEL_CATALOGO: { texto: "Retirada del catalogo", variante: "danger" },
};

/**
 * Como se pinta una herramienta en el agente: su estado y, si aplica, si se
 * reviso (una heredada) o si su configuracion la activa hoy (una derivada).
 */
export function insignias(h: AgentToolItem): Insignia[] {
  const lista: Insignia[] = [{ clave: "estado", ...ESTADO[h.status] }];
  if (h.derived) {
    if (h.activeByConfiguration !== null) {
      lista.push(
        h.activeByConfiguration
          ? { clave: "activa", texto: "Activa", variante: "success" }
          : { clave: "activa", texto: "Inactiva", variante: "neutral" },
      );
    }
  }
  if (h.origin === "HEREDADA" && h.reviewedAt) lista.push({ clave: "revision", texto: "Revisada", variante: "success" });
  return lista;
}

/** Cuantas no se ensenan porque el negocio no tiene su modulo; null si ninguna. */
export function ocultasPorModulo(n: number): string | null {
  if (n <= 0) return null;
  return n === 1
    ? "1 herramienta de un modulo que este negocio no tiene activo no se muestra."
    : `${n} herramientas de modulos que este negocio no tiene activos no se muestran.`;
}
