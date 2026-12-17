"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  acknowledgeShadowDifferences,
  approveModuleException,
  changeBusinessGovernanceMode,
  getAgentToolResolution,
  getBusinessGovernance,
  getGovernanceOverview,
  listModuleExceptions,
  listShadowDifferences,
  registerAgentAsNew,
  revokeModuleException,
  runGovernanceBatch,
} from "@/lib/api";
import type { ResultadoDePlataforma } from "@/lib/actions/campanas-de-la-plataforma";
import type {
  AgentGovernanceMode,
  AgentToolResolution,
  GovernanceBatchResult,
  GovernanceOverview,
  GovernancePreparation,
  GovernanceStep,
  ModuleException,
  ShadowDifference,
  ShadowDifferenceKey,
  ShadowDifferenceStatus,
} from "@/types";

/**
 * El gobierno de herramientas desde la plataforma (fase 5): el modo de cada
 * negocio, la preparacion por lotes, las diferencias de la sombra, las
 * excepciones de modulo y la resolucion de cada agente.
 *
 * <b>Ninguna accion comprueba permisos aqui</b>: el backend responde 403 a quien
 * no es superadministrador, a una llave de API y a una sesion de soporte. Lo que
 * si se hace es no fiarse de los argumentos.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLAVE = /^[a-z][a-z0-9_]{1,63}$/;
const MODOS = new Set<AgentGovernanceMode>(["LEGADO", "SOMBRA", "GOBERNADO"]);
const PASOS = new Set<GovernanceStep>(["HERENCIA_DEL_NEGOCIO", "HERENCIA_DE_LOS_AGENTES", "PASAR_A_SOMBRA"]);
const ESTADOS = new Set<ShadowDifferenceStatus>(["PENDIENTE", "ESPERADA", "CORREGIDA"]);
const TIPOS = new Set(["FALTARIA_EN_GOBERNADO", "SOBRARIA_EN_GOBERNADO"]);
const MAXIMO_POR_LOTE = 10;

/** Los 409 que la pantalla resuelve recargando. */
const CONFLICTOS = new Set([
  "agent_tools_mode_changed",
  "agent_tools_mode_transition_not_allowed",
  "agent_tools_mode_requirements",
  "agent_tools_module_exception_not_allowed",
  "agent_tools_agent_not_unmarked",
  "agent_tools_acknowledgement_not_allowed",
]);

function fallo(e: unknown, porDefecto: string): { ok: false; mensaje: string; conflicto?: boolean } {
  if (!(e instanceof BackendError)) return { ok: false, mensaje: porDefecto };
  if (e.status === 401) return { ok: false, mensaje: "Tu sesion ya no es valida. Vuelve a entrar." };
  if (e.status === 403) return { ok: false, mensaje: "No tienes permiso para esto." };
  if (e.status === 404) return { ok: false, mensaje: "Ese agente o ese negocio ya no existe." };
  if (CONFLICTOS.has(e.code)) return { ok: false, mensaje: e.message, conflicto: true };
  return { ok: false, mensaje: e.message };
}

function idValido(id: unknown): id is string {
  return typeof id === "string" && UUID.test(id);
}

function ficha(businessId: string) {
  revalidatePath(`/negocios/${businessId}`);
}

// ---------------------------------------------------------------- todos los negocios

export async function vistaGlobalDelGobiernoAction(): Promise<ResultadoDePlataforma<GovernanceOverview>> {
  try {
    return { ok: true, valor: await getGovernanceOverview() };
  } catch (e) {
    return fallo(e, "No se pudo leer el estado de los negocios.");
  }
}

export async function ejecutarLoteAction(
  paso: GovernanceStep,
  businessIds: string[],
): Promise<ResultadoDePlataforma<GovernanceBatchResult>> {
  if (!PASOS.has(paso)) return { ok: false, mensaje: "El paso no es valido." };
  if (!Array.isArray(businessIds) || businessIds.length === 0) return { ok: false, mensaje: "Elige al menos un negocio." };
  if (businessIds.length > MAXIMO_POR_LOTE) {
    return { ok: false, mensaje: `Como maximo ${MAXIMO_POR_LOTE} negocios por lote.` };
  }
  if (!businessIds.every(idValido) || new Set(businessIds).size !== businessIds.length) {
    return { ok: false, mensaje: "La lista de negocios no es valida." };
  }
  try {
    const valor = await runGovernanceBatch(paso, businessIds);
    revalidatePath("/superadmin/herramientas");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo ejecutar el lote. Intentalo de nuevo.");
  }
}

// ---------------------------------------------------------------- un negocio

export async function gobiernoDelNegocioAction(
  businessId: string,
): Promise<ResultadoDePlataforma<GovernancePreparation>> {
  if (!idValido(businessId)) return { ok: false, mensaje: "El negocio no es valido." };
  try {
    return { ok: true, valor: await getBusinessGovernance(businessId) };
  } catch (e) {
    return fallo(e, "No se pudo leer el modo del negocio.");
  }
}

export async function cambiarModoAction(
  businessId: string,
  desde: AgentGovernanceMode,
  hacia: AgentGovernanceMode,
): Promise<ResultadoDePlataforma<GovernancePreparation>> {
  if (!idValido(businessId)) return { ok: false, mensaje: "El negocio no es valido." };
  if (!MODOS.has(desde) || !MODOS.has(hacia)) return { ok: false, mensaje: "El modo no es valido." };
  try {
    const valor = await changeBusinessGovernanceMode(businessId, desde, hacia);
    ficha(businessId);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo cambiar el modo. Intentalo de nuevo.");
  }
}

export async function diferenciasDeLaSombraAction(
  businessId: string,
): Promise<ResultadoDePlataforma<ShadowDifference[]>> {
  if (!idValido(businessId)) return { ok: false, mensaje: "El negocio no es valido." };
  try {
    return { ok: true, valor: await listShadowDifferences(businessId) };
  } catch (e) {
    return fallo(e, "No se pudieron leer las diferencias.");
  }
}

export async function reconocerDiferenciasAction(
  businessId: string,
  estado: ShadowDifferenceStatus,
  items: ShadowDifferenceKey[],
  nota?: string | null,
): Promise<ResultadoDePlataforma<{ changed: number }>> {
  if (!idValido(businessId)) return { ok: false, mensaje: "El negocio no es valido." };
  if (!ESTADOS.has(estado)) return { ok: false, mensaje: "El estado no es valido." };
  const motivo = typeof nota === "string" ? nota.trim() : "";
  if (estado === "ESPERADA" && (motivo.length < 10 || motivo.length > 500)) {
    return { ok: false, mensaje: "Escribe el motivo de la decision (entre 10 y 500 caracteres)." };
  }
  if (!Array.isArray(items) || items.length === 0 || items.length > 200) {
    return { ok: false, mensaje: "Elige entre 1 y 200 diferencias." };
  }
  if (!items.every((i) => i && idValido(i.agentId) && CLAVE.test(i.tool) && TIPOS.has(i.kind))) {
    return { ok: false, mensaje: "La lista de diferencias no es valida." };
  }
  try {
    const valor = await acknowledgeShadowDifferences(businessId, estado, items, motivo === "" ? null : motivo);
    ficha(businessId);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudieron reconocer las diferencias.");
  }
}

export async function excepcionesDeModuloAction(
  businessId: string,
): Promise<ResultadoDePlataforma<ModuleException[]>> {
  if (!idValido(businessId)) return { ok: false, mensaje: "El negocio no es valido." };
  try {
    return { ok: true, valor: await listModuleExceptions(businessId) };
  } catch (e) {
    return fallo(e, "No se pudieron leer las excepciones de modulo.");
  }
}

export async function decidirExcepcionAction(
  businessId: string,
  agentId: string,
  tool: string,
  aprobar: boolean,
): Promise<ResultadoDePlataforma<null>> {
  if (!idValido(businessId) || !idValido(agentId)) return { ok: false, mensaje: "El negocio o el agente no es valido." };
  if (typeof tool !== "string" || !CLAVE.test(tool)) return { ok: false, mensaje: "La herramienta no es valida." };
  try {
    if (aprobar) await approveModuleException(businessId, agentId, tool);
    else await revokeModuleException(businessId, agentId, tool);
    ficha(businessId);
    return { ok: true, valor: null };
  } catch (e) {
    return fallo(e, "No se pudo guardar la decision. Intentalo de nuevo.");
  }
}

// ---------------------------------------------------------------- un agente

export async function registrarComoNuevoAction(
  businessId: string,
  agentId: string,
): Promise<ResultadoDePlataforma<null>> {
  if (!idValido(businessId) || !idValido(agentId)) return { ok: false, mensaje: "El negocio o el agente no es valido." };
  try {
    await registerAgentAsNew(businessId, agentId);
    ficha(businessId);
    return { ok: true, valor: null };
  } catch (e) {
    return fallo(e, "No se pudo registrar el agente. Intentalo de nuevo.");
  }
}

export async function resolucionDelAgenteAction(
  businessId: string,
  agentId: string,
): Promise<ResultadoDePlataforma<AgentToolResolution>> {
  if (!idValido(businessId) || !idValido(agentId)) return { ok: false, mensaje: "El negocio o el agente no es valido." };
  try {
    return { ok: true, valor: await getAgentToolResolution(businessId, agentId) };
  } catch (e) {
    return fallo(e, "No se pudo calcular como se resuelven sus herramientas.");
  }
}
