import * as React from "react";

import { cn } from "@/lib/utils";

interface AuthFieldProps {
  label: string;
  htmlFor: string;
  /** Texto de ayuda bajo el campo; se oculta si hay error. */
  hint?: string;
  error?: string;
  /**
   * Se pinta a la derecha de la etiqueta. Es donde va el estado en vivo
   * (fuerza de la contrasena, si las dos coinciden): informa mientras se
   * escribe sin gastar una linea propia, que en esta pantalla es cara.
   */
  action?: React.ReactNode;
  /** Se pinta bajo el control, antes de la ayuda o el error. */
  below?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Etiqueta sobre el control, con 8 px de separacion.
 *
 * No reutiliza `components/ui/field` porque el peso, el tamano y el negro casi
 * puro de la etiqueta son los del design system de acceso, no los del panel.
 * Lo que si conserva es su parte importante: el mensaje de error se enlaza con
 * `aria-describedby` para que un lector de pantalla lo anuncie al enfocar el
 * campo, en vez de limitarse a ponerse rojo.
 */
export function AuthField({
  label,
  htmlFor,
  hint,
  error,
  action,
  below,
  children,
  className,
}: AuthFieldProps) {
  const describedBy = error ? `${htmlFor}-error` : hint ? `${htmlFor}-hint` : undefined;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={htmlFor}
          className="block text-[length:var(--auth-label-size)] font-medium text-auth-title"
        >
          {label}
        </label>
        {action}
      </div>

      {React.isValidElement<Record<string, unknown>>(children)
        ? React.cloneElement(children, {
            id: htmlFor,
            "aria-invalid": error ? true : undefined,
            "aria-describedby": describedBy,
          })
        : children}

      {below}

      {error ? (
        <p id={`${htmlFor}-error`} className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-auth-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
