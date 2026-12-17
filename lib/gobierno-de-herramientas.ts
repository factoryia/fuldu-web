import type {
  AgentGovernanceMode,
  AgentToolExclusion,
  AgentToolModuleState,
  GovernanceBatchResultKind,
  GovernanceBusinessRow,
  GovernanceRequirement,
  GovernanceStep,
  ShadowDifference,
  ShadowDifferenceKind,
  ShadowDifferenceStatus,
} from "@/types";

/**
 * Lo que la pantalla dice del gobierno de herramientas de los agentes de clientes
 * (fase 5). Las reglas viven en el backend: aqui solo hay textos y como se
 * agrupa lo que el backend devuelve. Sin tildes, por la convencion del repo.
 */

type Variante = "neutral" | "success" | "warning" | "danger";

/** Que significa cada modo HOY, con el resolutor activo. */
export const MODO: Record<AgentGovernanceMode, { titulo: string; detalle: string; variante: Variante }> = {
  LEGADO: {
    titulo: "Legado",
    detalle: "Sus agentes reciben las herramientas como siempre: todo lo que aplica al negocio. Las asignaciones se guardan y todavia no deciden nada.",
    variante: "neutral",
  },
  SOMBRA: {
    titulo: "Sombra",
    detalle: "Sus agentes siguen recibiendo lo de siempre; en cada turno se compara con lo que daria el gobierno y se anotan las diferencias.",
    variante: "warning",
  },
  GOBERNADO: {
    titulo: "Gobernado",
    detalle: "Sus agentes reciben solo lo que el catalogo publica, el negocio habilita y cada agente tiene asignado, con sus modulos y condiciones. Si algo no se puede leer, solo la obligatoria.",
    variante: "success",
  },
};

/** El aviso que reemplaza al de "en preparacion" cuando el negocio ya esta GOBERNADO. */
export const AVISO_GOBERNADO =
  "Este negocio esta GOBERNADO: estas asignaciones son las que reciben sus agentes en cada conversacion.";

export const REQUISITO: Record<GovernanceRequirement, string> = {
  HERENCIA_DEL_NEGOCIO: "Disponibilidad del negocio preparada",
  HERENCIA_DE_LOS_AGENTES: "Herencia de todos los agentes",
  AGENTES_SIN_MARCA: "Ningun agente sin marca",
  CONSISTENCIA: "Sin asignaciones inconsistentes",
  DIAS_EN_SOMBRA: "Dias seguidos en SOMBRA",
  MUESTRA_SUFICIENTE: "Muestra suficiente",
  SIN_DIFERENCIAS_TECNICAS: "Sin diferencias tecnicas pendientes",
  SIN_DIFERENCIAS_ADMINISTRATIVAS_PENDIENTES: "Diferencias administrativas reconocidas",
  TELEMETRIA_CONSISTENTE: "Medicion verificada",
  OBLIGATORIA_PROTEGIDA: "Pasar a una persona protegida",
};

/** Lo que pasa con la herramienta en cada lado. */
export function ladoLegado(d: Pick<ShadowDifference, "entregaLegado">): string {
  return d.entregaLegado ? "La recibe" : "No la recibe";
}

export function ladoGobernado(d: Pick<ShadowDifference, "entregariaGobernado">): string {
  return d.entregariaGobernado ? "La recibiria" : "No la recibiria";
}

/** Por que no se pueden aceptar como esperadas: hay tecnicas entre las marcadas. */
export function tecnicasEntre(diferencias: ShadowDifference[]): ShadowDifference[] {
  return diferencias.filter((d) => !d.reconocible);
}

export const EXCLUSION: Record<AgentToolExclusion, string> = {
  SIN_CLASE: "Ya no existe en el codigo",
  NO_PUBLICADA: "No esta publicada en el catalogo",
  RETIRADA: "Retirada del catalogo",
  SIN_DISPONIBILIDAD_EN_EL_NEGOCIO: "El negocio no la tiene disponible",
  DESHABILITADA_EN_EL_NEGOCIO: "Deshabilitada en el negocio",
  NO_ASIGNADA: "No esta asignada a este agente",
  SIN_MODULO: "Su modulo esta apagado",
  CONDICIONES_NO_CUMPLIDAS: "Hoy no se cumplen sus condiciones",
  ERROR_AL_EVALUAR: "Fallo al evaluar sus condiciones",
  HERENCIA_DEL_AGENTE_PENDIENTE: "El agente no tiene su herencia completa",
  FALLO_DE_LECTURA: "No se pudo leer el gobierno",
};

export const MODULO: Record<AgentToolModuleState, string> = {
  NO_PIDE: "No pide modulo",
  ACTIVO: "Modulo activo",
  FALTA: "Falta el modulo",
  HEREDADA_SIN_MODULO: "Heredada sin su modulo: pendiente de decidir",
  EXCEPCION_APROBADA: "Excepcion de modulo aprobada",
};

export const TIPO_DE_DIFERENCIA: Record<ShadowDifferenceKind, string> = {
  FALTARIA_EN_GOBERNADO: "La perderia en GOBERNADO",
  SOBRARIA_EN_GOBERNADO: "GOBERNADO se la daria y hoy no la tiene",
};

export const ESTADO_DE_DIFERENCIA: Record<ShadowDifferenceStatus, { titulo: string; variante: Variante }> = {
  PENDIENTE: { titulo: "Pendiente", variante: "warning" },
  ESPERADA: { titulo: "Esperada", variante: "neutral" },
  CORREGIDA: { titulo: "Corregida", variante: "success" },
};

export const PASO: Record<GovernanceStep, { titulo: string; detalle: string }> = {
  HERENCIA_DEL_NEGOCIO: {
    titulo: "Preparar la disponibilidad",
    detalle: "Habilita en cada negocio las herramientas historicas, como heredadas.",
  },
  HERENCIA_DE_LOS_AGENTES: {
    titulo: "Preparar la herencia de los agentes",
    detalle: "Asigna a cada agente de antes las herramientas historicas, como heredadas, uno por uno.",
  },
  PASAR_A_SOMBRA: {
    titulo: "Pasar a SOMBRA",
    detalle: "Los agentes siguen recibiendo lo de siempre y empieza la comparacion. Nunca pasa a GOBERNADO.",
  },
};

export const RESULTADO_DEL_LOTE: Record<GovernanceBatchResultKind, { titulo: string; variante: Variante }> = {
  HECHO: { titulo: "Hecho", variante: "success" },
  YA_ESTABA: { titulo: "Ya estaba", variante: "neutral" },
  OMITIDO: { titulo: "Omitido", variante: "warning" },
  FALLO: { titulo: "Fallo", variante: "danger" },
};

/** Lo que se le pregunta a quien cambia el modo: que pasa con los agentes desde el turno siguiente. */
export function consecuencia(desde: AgentGovernanceMode, hacia: AgentGovernanceMode): string {
  if (hacia === "SOMBRA") {
    return "Desde el turno siguiente se compara lo de siempre con lo que daria el gobierno. Los agentes siguen recibiendo exactamente lo de siempre.";
  }
  if (hacia === "GOBERNADO") {
    return "Desde el turno siguiente cada agente recibe solo lo que tiene asignado y el negocio permite. Las diferencias de decision que no se reconocieron se aplican tal cual.";
  }
  return desde === "GOBERNADO"
    ? "Desde el turno siguiente los agentes vuelven a recibir todo lo que aplica al negocio. No se borra ninguna asignacion."
    : "Se deja de comparar y los agentes siguen recibiendo lo de siempre. Al volver a SOMBRA, los dias seguidos empiezan de cero.";
}

export const BOTON_DE_TRANSICION: Record<AgentGovernanceMode, string> = {
  LEGADO: "Volver a LEGADO",
  SOMBRA: "Pasar a SOMBRA",
  GOBERNADO: "Activar GOBERNADO",
};

/** Una diferencia se identifica por agente, herramienta y tipo. */
export function claveDe(d: Pick<ShadowDifference, "agentId" | "clave" | "tipo">): string {
  return `${d.agentId}|${d.clave}|${d.tipo}`;
}

/** Las tecnicas pendientes primero; despues las de decision pendientes; al final las reconocidas. */
export function ordenar(diferencias: ShadowDifference[]): ShadowDifference[] {
  const peso = (d: ShadowDifference) => (d.estado === "PENDIENTE" ? (d.tecnica ? 0 : 1) : 2);
  return [...diferencias].sort(
    (a, b) => peso(a) - peso(b) || b.ultimaVez.localeCompare(a.ultimaVez) || a.clave.localeCompare(b.clave),
  );
}

/**
 * Los negocios que se pueden meter en un lote de este paso: los que tienen ese
 * paso como siguiente y se pudieron leer. El backend vuelve a comprobarlo.
 */
export function elegiblesPara(paso: GovernanceStep, negocios: GovernanceBusinessRow[]): GovernanceBusinessRow[] {
  return negocios.filter((n) => n.error === null && n.siguiente === paso);
}

/** Cuantos dias faltan para cumplir los dias seguidos en SOMBRA; 0 si ya. */
export function diasQueFaltan(dias: number, minimo: number): number {
  return Math.max(0, minimo - dias);
}
