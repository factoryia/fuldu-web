/**
 * fetch al backend que aguanta un reinicio.
 *
 * Cada despliegue reinicia el backend y durante un minuto, mas o menos, no
 * acepta conexiones. El 16 de octubre de 2026 Adriana creo un producto justo
 * en ese rato y vio "No se pudo contactar el servidor"; al recargar ya
 * funcionaba.
 *
 * Solo se reintenta cuando la conexion NI SIQUIERA se abrio (rechazada, o el
 * nombre del contenedor todavia no existe): la peticion no llego al servidor,
 * asi que repetirla no puede crear nada dos veces, ni siquiera un POST. Un
 * corte a mitad de respuesta no se reintenta: ahi el servidor pudo haber
 * guardado.
 */

const SIN_CONEXION = new Set(["ECONNREFUSED", "ENOTFOUND", "EAI_AGAIN", "EHOSTUNREACH"]);

export const ESPERA_MAXIMA_MS = 60_000;
const PAUSA_MS = 2_000;

/** El codigo de red de un fetch fallido; undici lo esconde en `cause`. */
function codigoDe(error: unknown): string | undefined {
  let e: unknown = error;
  for (let i = 0; i < 4 && e && typeof e === "object"; i++) {
    const code = (e as { code?: unknown }).code;
    if (typeof code === "string") return code;
    e = (e as { cause?: unknown }).cause;
  }
  return undefined;
}

export function noAbrioConexion(error: unknown): boolean {
  const code = codigoDe(error);
  return code !== undefined && SIN_CONEXION.has(code);
}

export async function alBackend(
  url: string,
  init: RequestInit,
  { esperaMaxima = ESPERA_MAXIMA_MS, pausa = PAUSA_MS } = {},
): Promise<Response> {
  const limite = Date.now() + esperaMaxima;
  for (;;) {
    try {
      return await fetch(url, init);
    } catch (error) {
      if (!noAbrioConexion(error) || Date.now() + pausa > limite) throw error;
      await new Promise((r) => setTimeout(r, pausa));
    }
  }
}
