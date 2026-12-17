/**
 * Las reglas de los mensajes del cierre automatico que la pantalla necesita
 * para avisar mientras se escribe.
 *
 * Son copia de TextoDelCierre del backend, que es quien decide: aqui solo se
 * adelanta el aviso para que nadie descubra al guardar que su mensaje no cabe.
 */

/** La unica variable que entienden los mensajes. */
export const VARIABLE = "{nombre}";

/**
 * Lo que puede llegar a ocupar en UTF-8, con cada {nombre} a su maximo.
 *
 * Instagram mide en bytes y no en letras: una tilde cuenta 2 y un emoji 4.
 */
export function bytesMaximos(texto: string, bytesDelNombre: number): number {
  const partes = texto.trim().split(VARIABLE);
  return new TextEncoder().encode(partes.join("")).length + (partes.length - 1) * bytesDelNombre;
}

/** Si tiene llaves que no son {nombre}: el servidor no lo deja guardar. */
export function tieneOtrasLlaves(texto: string): boolean {
  const sinVariable = texto.split(VARIABLE).join("");
  return sinVariable.includes("{") || sinVariable.includes("}");
}

/** 30 -> "30 min", 120 -> "2 h", 90 -> "1 h 30 min". */
export function duracion(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

/**
 * Si el servidor lo rechazaria: llaves que no son {nombre} o mas bytes de los
 * que caben. Para no dejar guardar lo que va a fallar; el que decide sigue
 * siendo el servidor.
 */
export function textoQueNoSirve(texto: string, maxBytes: number | null, bytesDelNombre: number): boolean {
  if (tieneOtrasLlaves(texto)) return true;
  return maxBytes != null && texto.trim() !== "" && bytesMaximos(texto, bytesDelNombre) > maxBytes;
}
