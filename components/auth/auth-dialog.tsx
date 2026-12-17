"use client";

import * as React from "react";
import type { ReactNode } from "react";
import { X } from "lucide-react";

/**
 * Modal de la superficie de acceso.
 *
 * Usa el <dialog> nativo por lo que `showModal()` trae hecho y bien: el foco
 * queda atrapado dentro, el resto de la pagina se vuelve inerte para teclado y
 * lectores de pantalla, y el fondo se pinta con ::backdrop sin un elemento
 * extra.
 *
 * Lo que NO usa es el evento `close` del elemento, y eso es deliberado. Es un
 * evento que no burbujea, la delegacion de React no lo recoge, y en el
 * navegador donde se probo esto no llega siquiera a un listener puesto a mano
 * sobre el propio elemento. Un cierre que depende de el falla en silencio: el
 * modal desaparece de la vista pero quien lo abrio sigue creyendo que esta
 * abierto, y ya no hay forma de volver a el.
 *
 * Asi que el cierre pasa siempre por `onClose`, en las tres vias posibles: el
 * aspa, el fondo y la tecla Escape. Escape se atiende con `keydown`, que si
 * burbuja y funciona en todas partes, y se le corta el comportamiento por
 * defecto para que el navegador no cierre el elemento por su cuenta y deje el
 * estado descuadrado.
 *
 * Quien lo usa decide si renderizarlo: no hay un estado "abierto" duplicado
 * dentro.
 *
 * Vive en el top layer, pero hereda los tokens `--auth-*` igual: la herencia de
 * propiedades personalizadas sigue el arbol del DOM, no la capa de pintado.
 */
export function AuthDialog({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description?: ReactNode;
  /** Unica via de cierre. Quien lo recibe deja de renderizar el modal. */
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);

  // Sin dependencias: abrir es cosa del montaje. Volver a ejecutarlo tras un
  // cierre reabriria lo que la persona acaba de cerrar.
  React.useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // El <dialog> ocupa toda la pantalla y su area util es el contenido:
        // un clic cuyo destino sea el propio dialogo viene del fondo.
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="auth-dialog-title"
      // `m-auto` no es decorativo: el navegador centra un <dialog> modal con
      // `margin: auto`, y el preflight de Tailwind pone `margin: 0` a todo, asi
      // que sin esto el modal se pega a la esquina superior izquierda.
      className="m-auto w-[min(92vw,540px)] rounded-[var(--auth-r-card)] bg-auth-card p-0 text-auth-title shadow-[var(--auth-card-shadow)] backdrop:bg-black/60 backdrop:backdrop-blur-[2px]"
    >
      <div className="max-h-[85vh] overflow-y-auto px-[var(--auth-card-px)] py-[var(--auth-card-py)]">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <h2
              id="auth-dialog-title"
              className="text-[length:var(--auth-title-size)] font-semibold leading-tight tracking-[-0.02em] text-auth-title"
            >
              {title}
            </h2>
            {description && (
              <p className="text-[length:var(--auth-meta-size)] leading-snug text-auth-subtle">
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="-mr-2 -mt-1 flex size-9 shrink-0 items-center justify-center rounded-[var(--auth-r-action)] text-auth-placeholder transition-colors hover:bg-auth-title/[0.05] hover:text-auth-title"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="mt-6">{children}</div>
      </div>
    </dialog>
  );
}
