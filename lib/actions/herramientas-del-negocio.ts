"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  getPlatformBusinessAgentTools,
  getPlatformBusinessAgentToolsInheritancePreview,
  preparePlatformBusinessAgentToolsInheritance,
  savePlatformBusinessAgentTools,
} from "@/lib/api";
import type { ResultadoDePlataforma } from "@/lib/actions/campanas-de-la-plataforma";
import type {
  AgentToolInheritancePlan,
  AgentToolInheritanceResult,
  BusinessAgentTools,
  BusinessAgentToolsInput,
} from "@/types";

/**
 * Las herramientas de los agentes de clientes de un negocio, desde su ficha
 * (pestana "Herramientas de agentes"). No son las del asistente del equipo
 * (lib/actions/plataforma, pestana "Asistente").
 *
 * <b>Ninguna accion comprueba permisos aqui</b>, como en las demas de
 * plataforma: el backend responde 403 a quien no sea superadministrador, a una
 * llave de API y desde una sesion de soporte. Lo que si se hace es no fiarse de
 * los argumentos: una accion de servidor se puede llamar desde fuera con lo que
 * se quiera.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLAVE = /^[a-z][a-z0-9_]{1,63}$/;
/** Hoy son 21 y pocas mas: un tope holgado para no mandar al backend cualquier cosa. */
const MAXIMO = 200;

/** Los dos 409 que la pantalla resuelve recargando. */
const CONFLICTOS = new Set(["business_agent_tools_changed", "agent_tools_inheritance_pending"]);

function fallo(e: unknown, porDefecto: string): { ok: false; mensaje: string; conflicto?: boolean } {
  if (!(e instanceof BackendError)) return { ok: false, mensaje: porDefecto };
  if (e.status === 401) return { ok: false, mensaje: "Tu sesion ya no es valida. Vuelve a entrar." };
  if (e.status === 403) {
    return { ok: false, mensaje: "Solo un superadministrador, desde el panel de plataforma, puede cambiar esto." };
  }
  if (e.status === 404) return { ok: false, mensaje: "Ese negocio ya no existe." };
  if (CONFLICTOS.has(e.code)) return { ok: false, mensaje: e.message, conflicto: true };
  return { ok: false, mensaje: e.message };
}

function rutaDeLaFicha(businessId: string) {
  return `/negocios/${businessId}`;
}

/** Lo que llega tiene la forma que espera el backend; el contenido lo valida el. */
function forma(businessId: string, input?: BusinessAgentToolsInput): string | null {
  if (typeof businessId !== "string" || !UUID.test(businessId)) return "El negocio no es valido.";
  if (input === undefined) return null;
  if (!input || typeof input !== "object") return "Faltan los datos.";
  if (typeof input.version !== "string" || input.version.trim() === "" || input.version.length > 128) {
    return "Falta la version que se leyo.";
  }
  if (!Array.isArray(input.tools) || input.tools.length > MAXIMO) return "La lista de herramientas no es valida.";
  if (!input.tools.every((t) => typeof t === "string" && CLAVE.test(t))) {
    return "La lista de herramientas no es valida.";
  }
  return null;
}

/** La ficha como esta ahora: para recargar despues de un 409. */
export async function herramientasDelNegocioAction(
  businessId: string,
): Promise<ResultadoDePlataforma<BusinessAgentTools>> {
  const problema = forma(businessId);
  if (problema) return { ok: false, mensaje: problema };
  try {
    return { ok: true, valor: await getPlatformBusinessAgentTools(businessId) };
  } catch (e) {
    return fallo(e, "No se pudieron leer las herramientas del negocio.");
  }
}

/** Deja habilitadas exactamente estas herramientas y devuelve la ficha como quedo. */
export async function guardarHerramientasDelNegocioAction(
  businessId: string,
  input: BusinessAgentToolsInput,
): Promise<ResultadoDePlataforma<BusinessAgentTools>> {
  const problema = forma(businessId, input);
  if (problema) return { ok: false, mensaje: problema };
  try {
    const valor = await savePlatformBusinessAgentTools(businessId, {
      version: input.version,
      tools: [...new Set(input.tools)],
    });
    revalidatePath(rutaDeLaFicha(businessId));
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudieron guardar las herramientas. Intentalo de nuevo.");
  }
}

/** Lo que haria la herencia ahora mismo. No escribe nada. */
export async function vistaPreviaDeLaHerenciaAction(
  businessId: string,
): Promise<ResultadoDePlataforma<AgentToolInheritancePlan>> {
  const problema = forma(businessId);
  if (problema) return { ok: false, mensaje: problema };
  try {
    return { ok: true, valor: await getPlatformBusinessAgentToolsInheritancePreview(businessId) };
  } catch (e) {
    return fallo(e, "No se pudo calcular la herencia.");
  }
}

/**
 * Prepara la herencia y devuelve lo que hizo junto con la ficha como quedo: la
 * pantalla pinta lo que dice el servidor, no lo que se esperaba.
 */
export async function prepararLaHerenciaAction(
  businessId: string,
): Promise<ResultadoDePlataforma<{ resultado: AgentToolInheritanceResult; ficha: BusinessAgentTools }>> {
  const problema = forma(businessId);
  if (problema) return { ok: false, mensaje: problema };
  let resultado: AgentToolInheritanceResult;
  try {
    resultado = await preparePlatformBusinessAgentToolsInheritance(businessId);
  } catch (e) {
    return fallo(e, "No se pudo preparar la herencia. Intentalo de nuevo.");
  }
  revalidatePath(rutaDeLaFicha(businessId));
  try {
    return { ok: true, valor: { resultado, ficha: await getPlatformBusinessAgentTools(businessId) } };
  } catch (e) {
    // La herencia SI quedo: que la pantalla no diga lo contrario.
    const f = fallo(e, "No se pudo releer la ficha.");
    return {
      ok: false,
      mensaje: `La herencia quedo preparada, pero no se pudo releer la ficha: ${f.mensaje} Recarga la pagina.`,
      conflicto: true,
    };
  }
}
