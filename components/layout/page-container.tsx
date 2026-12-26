/**
 * El marco de una pantalla del panel.
 *
 * `content` fija el mismo ancho que Complementos (`max-w-4xl`): Perfil, Planes,
 * Saldo y Apariencia lo usan para no estirarse a pantalla completa. Sin el, el
 * panel sigue a ancho completo (cuentas, tablas, etc.).
 *
 * `narrow` queda para el alta de un negocio u otros formularios de un paso.
 *
 * `flex-1 min-h-0` es el que hace scrollable el panel. Sin eso, un formulario
 * alto infla el shell entero y se hace scroll de la pagina: el rail se sale
 * por arriba y abajo queda un hueco vacio.
 *
 * Sin `overscroll-y-contain`, a proposito: en el panel de superadministrador
 * quien hace scroll es el `main`, y este marco no tiene nada que desplazar.
 * Chrome aplica `contain` tambien en ese caso, asi que la rueda moria aqui y
 * no se podia bajar. El rebote de la pagina se corta en `html` (globals.css).
 */
export function PageContainer({
  children,
  narrow = false,
  content = false,
}: {
  children: React.ReactNode;
  narrow?: boolean;
  /** Mismo max-width que Complementos: legible, no a pantalla completa. */
  content?: boolean;
}) {
  if (narrow) {
    return (
      <div className="mx-auto min-h-0 w-full max-w-xl flex-1 overflow-y-auto bg-page motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 px-5 py-5 sm:px-8 sm:py-8">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-0 w-full flex-1 overflow-y-auto bg-page motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 px-5 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
      {content ? <div className="mx-auto w-full max-w-4xl">{children}</div> : children}
    </div>
  );
}
