/**
 * Las dos capas de fondo de las pantallas de acceso.
 *
 * Ninguna es decorativa por gusto: la reticula da escala y precision a una
 * pantalla que, por lo demas, es casi toda espacio negativo, y el halo coral
 * es lo unico que aporta identidad de marca sin meter color en los controles.
 *
 * Los dos degradados viven en `--auth-grid` y `--auth-glow` (globals.css), no
 * aqui: por eso el modo oscuro sale solo.
 */

/** Reticula geometrica a pagina completa, desvanecida hacia los bordes. */
export function AuthBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 bg-[image:var(--auth-grid)]"
      style={{
        backgroundSize: "64px 64px",
        // La mascara evita el efecto "papel milimetrado": la reticula solo se
        // insinua alrededor de la card y desaparece antes de tocar los bordes.
        maskImage: "radial-gradient(ellipse 78% 62% at 50% 38%, black 12%, transparent 78%)",
        WebkitMaskImage: "radial-gradient(ellipse 78% 62% at 50% 38%, black 12%, transparent 78%)",
      }}
    />
  );
}

/**
 * Halo coral difuminado. Se ancla al contenedor de la card (no al viewport)
 * para que quede siempre tras su borde superior, sea cual sea el alto de la
 * pantalla.
 */
export function BrandGlow() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-0 h-[380px] w-[620px] -translate-x-1/2 -translate-y-1/2 bg-[image:var(--auth-glow)] sm:h-[520px] sm:w-[880px]"
    />
  );
}
