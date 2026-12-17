/**
 * La condicion de entrada de un evento no lleva precios: el precio va en
 * Cover. Pachamama (13 de octubre de 2026): con "$25.000" en la condicion y
 * "$50.000" en el cover, el agente dijo dos precios. Es la misma regla que
 * valida el backend (Event.tienePrecio); aqui sirve para avisar mientras se
 * escribe.
 */
const DINERO = /\$\s*\d|\b\d{1,3}(?:[.,]\d{3})+\b|\b\d+\s*(?:mil|k|lucas)\b|\bcop\b|\bpesos\b/i;

export const SIN_PRECIOS = "Aquí no van precios: el precio del evento va en Cover.";

export function tienePrecio(texto: string | null | undefined): boolean {
  return !!texto && DINERO.test(texto);
}
