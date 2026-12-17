/**
 * Si el sidebar principal (IconRail) va abierto o contraido.
 *
 * Se guarda en una cookie y no en localStorage para que el layout la lea en el
 * servidor: el primer pintado ya sale con el ancho elegido, sin parpadear al
 * cargar. Sin cookie, arranca abierto por defecto.
 */
export const COOKIE_SIDEBAR_PRINCIPAL = "shell-sidebar";

const CONTRAIDO = "contraido";

/** Lo que dice la cookie. Sin ella, abierto por defecto. */
export function railContraido(valor: string | null | undefined): boolean {
  return valor === CONTRAIDO;
}

/** Recuerda la eleccion un ano en este navegador. Solo en el cliente. */
export function recordarRail(contraido: boolean) {
  document.cookie = `${COOKIE_SIDEBAR_PRINCIPAL}=${contraido ? CONTRAIDO : "abierto"}; path=/; max-age=31536000; samesite=lax`;
}
