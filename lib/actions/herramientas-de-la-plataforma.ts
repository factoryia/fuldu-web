"use server";

import { revalidatePath } from "next/cache";

import { BackendError, getPlatformAgentTool, savePlatformAgentTool } from "@/lib/api";
import type { ResultadoDePlataforma } from "@/lib/actions/campanas-de-la-plataforma";
import type { AgentToolCatalogInput, AgentToolDetail } from "@/types";

/**
 * El catalogo de herramientas de los agentes de clientes, desde
 * /superadmin/herramientas. No son las herramientas del asistente del equipo
 * (lib/actions/plataforma, ficha del negocio).
 *
 * <b>Ninguna accion comprueba permisos aqui</b>, como en las demas acciones de
 * plataforma: el backend responde 403 a quien no sea superadministrador, a una
 * llave de API y desde una sesion de soporte, y esa es la reja de verdad. Lo que
 * si se hace es no fiarse de los argumentos: una accion de servidor se puede
 * llamar desde fuera con lo que se quiera.
 */

const RUTA = "/superadmin/herramientas";
const CLAVE = /^[a-z][a-z0-9_]{1,63}$/;
const CATEGORIA = /^[A-Z][A-Z0-9_]{1,31}$/;
const ESTADOS = new Set(["SIN_PUBLICAR", "PUBLICADA", "RETIRADA"]);

function fallo(e: unknown, porDefecto: string): { ok: false; mensaje: string } {
  if (!(e instanceof BackendError)) return { ok: false, mensaje: porDefecto };
  if (e.status === 401) return { ok: false, mensaje: "Tu sesion ya no es valida. Vuelve a entrar." };
  if (e.status === 403) return { ok: false, mensaje: "Solo un superadministrador puede cambiar el catalogo." };
  if (e.status === 404) return { ok: false, mensaje: "Esa herramienta ya no existe en el codigo." };
  return { ok: false, mensaje: e.message };
}

/** Lo que llega tiene la forma que espera el backend; el contenido lo valida el. */
function forma(clave: string, input: AgentToolCatalogInput): string | null {
  if (typeof clave !== "string" || !CLAVE.test(clave)) return "La herramienta no es valida.";
  if (!input || typeof input !== "object") return "Faltan los datos.";
  if (!ESTADOS.has(input.status)) return "El estado no es valido.";
  if (!Array.isArray(input.categories) || input.categories.length > 20) return "Las categorias no son validas.";
  if (!input.categories.every((c) => typeof c === "string" && CATEGORIA.test(c))) {
    return "Las categorias no son validas.";
  }
  return null;
}

/** Deja la herramienta con este estado y estas categorias, y devuelve como quedo con su historial. */
export async function guardarHerramientaDelCatalogoAction(
  clave: string,
  input: AgentToolCatalogInput,
): Promise<ResultadoDePlataforma<AgentToolDetail>> {
  const problema = forma(clave, input);
  if (problema) return { ok: false, mensaje: problema };
  try {
    const valor = await savePlatformAgentTool(clave, {
      status: input.status,
      categories: [...new Set(input.categories)],
    });
    revalidatePath(RUTA);
    return { ok: true, valor };
  } catch (e) {
    return fallo(e, "No se pudo guardar la herramienta. Intentalo de nuevo.");
  }
}

/** La herramienta con sus ultimos cambios: lo que ensena el modal al abrirse. */
export async function fichaDeHerramientaAction(clave: string): Promise<ResultadoDePlataforma<AgentToolDetail>> {
  if (typeof clave !== "string" || !CLAVE.test(clave)) return { ok: false, mensaje: "La herramienta no es valida." };
  try {
    return { ok: true, valor: await getPlatformAgentTool(clave) };
  } catch (e) {
    return fallo(e, "No se pudo leer el historial de la herramienta.");
  }
}
