/**
 * Si el sidebar de Tienda (/admin) va abierto o contraido.
 *
 * Se guarda en una cookie y no en localStorage para que el layout la lea en el
 * servidor: el primer pintado ya sale con el ancho elegido, sin que el menu se
 * abra y se cierre al cargar. Es solo una preferencia de pantalla; no viaja al
 * backend.
 */
export const COOKIE_SIDEBAR_ADMIN = "admin-sidebar";

const CONTRAIDO = "contraido";

/** Lo que dice la cookie. Sin ella, abierto, como siempre. */
export function sidebarContraido(valor: string | null | undefined): boolean {
  return valor === CONTRAIDO;
}

/** Recuerda la eleccion un ano en este navegador. Solo en el cliente. */
export function recordarSidebar(contraido: boolean) {
  document.cookie = `${COOKIE_SIDEBAR_ADMIN}=${contraido ? CONTRAIDO : "abierto"}; path=/; max-age=31536000; samesite=lax`;
}
