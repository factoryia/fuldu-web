/**
 * Conversaciones que ESTE cliente acaba de marcar como leidas.
 *
 * Al abrir un chat el backend avisa por WebSocket y el realtime hacia
 * `router.refresh()`, que vuelve a pedir el layout entero (~15 s). Como el
 * aviso lo provocamos nosotros, hay que ignorarlo unos segundos: la lista ya
 * se actualizo en local con el evento inbox:leido.
 */
const recien = new Map<string, number>();

const VIGENCIA_MS = 8_000;

export function anotarLecturaPropia(conversationId: string) {
  recien.set(conversationId, Date.now());
}

export function esLecturaPropia(conversationId: string): boolean {
  if (!conversationId) return false;
  const cuando = recien.get(conversationId);
  if (cuando == null) return false;
  if (Date.now() - cuando > VIGENCIA_MS) {
    recien.delete(conversationId);
    return false;
  }
  return true;
}
