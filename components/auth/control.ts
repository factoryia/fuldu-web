/**
 * Medidas compartidas por los controles de las pantallas de acceso.
 *
 * Todas salen de variables CSS (globals.css) en lugar de clases fijas: la
 * escala completa de la pantalla se ajusta ahi, en un solo sitio, y el salto a
 * movil lo hace una media query en vez de repetir un `sm:` por componente.
 */

/** Caja: alto, radio, borde y fondo. Sirve para inputs y para los botones sociales. */
export const authSurface =
  "h-[var(--auth-control-h)] rounded-[var(--auth-r-field)] border border-auth-line bg-auth-card shadow-[0_4px_10px_rgb(0_0_0/0.04)]";

/** La caja anterior mas el texto y el padding horizontal de un campo. */
export const authControl = `${authSurface} w-full px-5 text-[15px] text-auth-title placeholder:text-auth-placeholder`;
