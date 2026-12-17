import type { ReactNode } from "react";

/**
 * Dos filetes de 1 px con una etiqueta en medio.
 *
 * Separa el acceso federado del formulario ("o") y tambien los bloques del
 * registro ("Tu empresa", "Tu cuenta"): un unico recurso para todas las
 * divisiones de la superficie de acceso.
 */
export function AuthDivider({
  children,
  "aria-hidden": ariaHidden,
}: {
  children: ReactNode;
  "aria-hidden"?: boolean;
}) {
  return (
    <div aria-hidden={ariaHidden} className="flex items-center gap-4">
      <span className="h-px flex-1 bg-auth-line" />
      <span className="text-xs font-medium uppercase tracking-[0.18em] text-auth-subtle">
        {children}
      </span>
      <span className="h-px flex-1 bg-auth-line" />
    </div>
  );
}
