"use client";

import * as React from "react";
import type { ReactNode } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Modal del panel.
 *
 * Usa el <dialog> nativo y `showModal()`: el foco queda atrapado, el resto de
 * la pagina se vuelve inerte y el fondo se pinta con ::backdrop. El evento
 * `close` del elemento no se usa: no burbujea y en algunos navegadores ni
 * llega a un listener puesto a mano, asi que el modal desaparece de la vista
 * y el estado de quien lo abrio se queda descuadrado. El cierre pasa siempre
 * por `onClose` (aspa, fondo, Escape).
 *
 * `m-auto` no es decorativo: el navegador centra un dialog modal con
 * `margin: auto`, y el preflight de Tailwind pone `margin: 0`.
 *
 * Con `footer`, cabecera y pie quedan fijos y solo el cuerpo se desplaza: un
 * unico scroll, y los botones de guardar siempre a la vista. Sin `footer` el
 * modal entero se desplaza, como siempre.
 */
export function Dialog({
  title,
  description,
  onClose,
  children,
  size = "md",
  footer,
  className,
}: {
  title: string;
  description?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  size?: "md" | "lg" | "xl" | "full";
  /** Pie fijo bajo el cuerpo desplazable (botones de guardar/cancelar). */
  footer?: ReactNode;
  /** Ajustes puntuales del contenedor, p. ej. un ancho intermedio. */
  className?: string;
}) {
  const ref = React.useRef<HTMLDialogElement>(null);
  const titleId = React.useId();

  React.useEffect(() => {
    ref.current?.showModal();
  }, []);

  const cabecera = (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 id={titleId} className="text-base font-semibold tracking-tight">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar"
        className="-mr-1.5 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );

  return (
    <dialog
      ref={ref}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby={titleId}
      className={cn(
        "modal-animado m-auto max-h-[85vh] overflow-y-auto rounded-2xl border border-border bg-card p-0 text-foreground shadow-md backdrop:bg-black/50",
        size === "full"
          ? "h-[min(92vh,56rem)] w-[min(96vw,72rem)] max-h-none overflow-hidden"
          : size === "xl"
            ? "w-[min(94vw,56rem)]"
            : size === "lg"
              ? "w-[min(92vw,40rem)]"
              : "w-[min(92vw,32rem)]",
        // El scroll pasa al cuerpo: el dialog no se desplaza.
        footer != null && "overflow-hidden",
        className,
      )}
    >
      {footer != null ? (
        // 85vh menos el borde de arriba y el de abajo del dialog.
        <div className="flex max-h-[calc(85vh-2px)] flex-col">
          <div className="shrink-0 border-b border-border px-6 pb-4 pt-5">{cabecera}</div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">{children}</div>
          <div className="shrink-0 border-t border-border bg-card px-6 py-4">{footer}</div>
        </div>
      ) : (
        <div className="px-6 py-5">
          {cabecera}
          <div className="mt-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}
