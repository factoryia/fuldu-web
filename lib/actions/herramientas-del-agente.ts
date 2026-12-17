"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  changeAgentTools,
  changePlatformAgentTools,
  getAgentTools,
  getPlatformAgentsInheritancePreview,
  getPlatformBusinessAgent,
  listPlatformBusinessAgents,
  runPlatformAgentInheritance,
  runPlatformAgentsInheritance,
} from "@/lib/api";
import type { ResultadoDePlataforma } from "@/lib/actions/campanas-de-la-plataforma";
import type {
  AgentTools,
  AgentToolsChange,
  AgentsInheritancePreview,
  AgentsInheritanceResult,
  PlatformAgentDetail,
  PlatformAgentSummary,
} from "@/types";

/**
 * Las herramientas de cada agente (gobierno de herramientas, fase 4): las del
 * negocio desde /agentes y las de la plataforma desde la ficha del negocio.
 *
 * <b>Ninguna accion comprueba permisos aqui</b>: el backend responde 403 a quien
 * no tiene GET/PUT_HERRAMIENTAS_AGENTE (o no es superadministrador en las de la
 * plataforma), a una llave de API y a la sesion de soporte de solo lectura. Lo
 * que si se hace es no fiarse de los argumentos: una accion de servidor se
 * puede llamar desde fuera con lo que se quiera.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLAVE = /^[a-z][a-z0-9_]{1,63}$/;
const MAXIMO = 200;

/** Los 409 que la pantalla resuelve recargando. */
const CONFLICTOS = new Set([
  "agent_tools_changed",
  "agent_tools_agent_inheritance_pending",
  "agent_tools_business_inheritance_pending",
  "agent_tools_inheritance_blocked",
]);

function fallo(e: unknown, porDefecto: string): { ok: false; mensaje: string; conflicto?: boolean } {
  if (!(e instanceof BackendError)) return { ok: false, mensaje: porDefecto };
  if (e.status === 401) return { ok: false, mensaje: "Tu sesion ya no es valida. Vuelve a entrar." };
  if (e.status === 403) return { ok: false, mensaje: "No tienes permiso para esto." };
  if (e.status === 404) return { ok: false, mensaje: "Ese agente o ese negocio ya no existe." };
  if (CONFLICTOS.has(e.code)) return { ok: false, mensaje: e.message, conflicto: true };
  return { ok: false, mensaje: e.message };
}

function ids(businessId: string, agentId?: string): string | null {
  if (typeof businessId !== "string" || !UUID.test(businessId)) return "El negocio no es valido.";
  if (agentId !== undefined && (typeof agentId !== "string" || !UUID.test(agentId))) return "El agente no es valido.";
  return null;
}

/** Lo que llega tiene la forma que espera el backend; el contenido lo valida el. */
function forma(c: AgentToolsChange): string | null {
  if (!c || typeof c !== "object") return "Faltan los cambios.";
  if (typeof c.version !== "string" || c.version.trim() === "" || c.version.length > 128) {
    return "Falta la version que se leyo.";
  }
  for (const lista of [c.agregar, c.quitar, c.marcarRevisadas]) {
    if (!Array.isArray(lista) || lista.length > MAXIMO) return "La lista de herramientas no es valida.";
    if (!lista.every((k) => typeof k === "string" && CLAVE.test(k))) return "La lista de herramientas no es valida.";
  }
  return null;
}

function limpio(c: AgentToolsChange): AgentToolsChange {
  return {
    version: c.version,
    agregar: [...new Set(c.agregar)],
    quitar: [...new Set(c.quitar)],
    marcarRevisadas: [...new Set(c.marcarRevisadas)],
  };
}

// ---------------------------------------------------------------- negocio (/agentes)

export async function herramientasDelAgenteAction(
  businessId: string,
  agentId: string,
): Promise<ResultadoDePlataforma<AgentTools>> {
  const problema = ids(businessId, agentId);
  if (problema) return { ok: false, mensaje: problema };
  try {
    return { ok: true, valor: await getAgentTools(businessId, agentId) };
  } catch (e) {
    return fallo(e, "No se pudieron leer las herramientas del agente.");
  }
}

export async function cambiarHerramientasDelAgenteAction(
  businessId: string,
  agentId: string,
  cambio: AgentToolsChange,
): Promise<ResultadoDePlataforma<AgentTools>> {
  const problema = ids(businessId, agentId) ?? forma(cambio);
  if (problema) return { ok: false, mensaje: problema };
  try {
    const valor = await changeAgentTools(businessId, agentId, limpio(cambio));
    revalidatePath("/agentes");
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudieron guardar las herramientas. Intentalo de nuevo.");
  }
}

// ---------------------------------------------------------------- plataforma (ficha del negocio)

function rutaDeLaFicha(businessId: string) {
  return `/negocios/${businessId}`;
}

export async function agentesDelNegocioAction(
  businessId: string,
): Promise<ResultadoDePlataforma<PlatformAgentSummary[]>> {
  const problema = ids(businessId);
  if (problema) return { ok: false, mensaje: problema };
  try {
    return { ok: true, valor: await listPlatformBusinessAgents(businessId) };
  } catch (e) {
    return fallo(e, "No se pudieron leer los agentes del negocio.");
  }
}

export async function fichaDelAgenteAction(
  businessId: string,
  agentId: string,
): Promise<ResultadoDePlataforma<PlatformAgentDetail>> {
  const problema = ids(businessId, agentId);
  if (problema) return { ok: false, mensaje: problema };
  try {
    return { ok: true, valor: await getPlatformBusinessAgent(businessId, agentId) };
  } catch (e) {
    return fallo(e, "No se pudo leer el agente.");
  }
}

/** La vista de herramientas del agente desde la plataforma, para recargar tras un 409. */
export async function herramientasDelAgentePlataformaAction(
  businessId: string,
  agentId: string,
): Promise<ResultadoDePlataforma<AgentTools>> {
  const r = await fichaDelAgenteAction(businessId, agentId);
  return r.ok ? { ok: true, valor: r.valor.tools } : r;
}

export async function cambiarHerramientasDelAgentePlataformaAction(
  businessId: string,
  agentId: string,
  cambio: AgentToolsChange,
): Promise<ResultadoDePlataforma<AgentTools>> {
  const problema = ids(businessId, agentId) ?? forma(cambio);
  if (problema) return { ok: false, mensaje: problema };
  try {
    const valor = await changePlatformAgentTools(businessId, agentId, limpio(cambio));
    revalidatePath(rutaDeLaFicha(businessId));
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudieron guardar las herramientas. Intentalo de nuevo.");
  }
}

export async function vistaPreviaDeLaHerenciaDeAgentesAction(
  businessId: string,
): Promise<ResultadoDePlataforma<AgentsInheritancePreview>> {
  const problema = ids(businessId);
  if (problema) return { ok: false, mensaje: problema };
  try {
    return { ok: true, valor: await getPlatformAgentsInheritancePreview(businessId) };
  } catch (e) {
    return fallo(e, "No se pudo calcular la herencia de los agentes.");
  }
}

/** Para todos los agentes pendientes del negocio, o para uno si se pasa su id. */
export async function heredarHerramientasDeAgentesAction(
  businessId: string,
  agentId?: string,
): Promise<ResultadoDePlataforma<AgentsInheritanceResult>> {
  const problema = ids(businessId, agentId);
  if (problema) return { ok: false, mensaje: problema };
  try {
    const valor = agentId
      ? await runPlatformAgentInheritance(businessId, agentId)
      : await runPlatformAgentsInheritance(businessId);
    revalidatePath(rutaDeLaFicha(businessId));
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo preparar la herencia de los agentes. Intentalo de nuevo.");
  }
}
