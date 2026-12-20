"use client";

import { useId, useRef, type ReactNode } from "react";
import { ChevronRight, X } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Una casilla que se toca y abre su contenido en un modal.
 *
 * La casilla dice lo minimo -titulo y un vistazo-; todo lo demas vive dentro.
 * El contenido queda montado al cerrar (como en un <details>), asi que un
 * formulario a medio escribir no se pierde.
 */
export function CajaModal({
  titulo,
  icono,
  resumen,
  cabecera,
  className,
  children,
}: {
  titulo: string;
  icono?: ReactNode;
  resumen?: ReactNode;
  /** Para pintar la casilla a mano en vez de icono + titulo + resumen. */
  cabecera?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  function abrir() {
    const d = ref.current;
    if (!d) return;
    // jsdom no trae showModal.
    if (d.showModal) d.showModal();
    else d.open = true;
  }
  function cerrar() {
    const d = ref.current;
    if (!d) return;
    if (d.close) d.close();
    else d.open = false;
  }

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        aria-haspopup="dialog"
        className={cn(
          "group flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left transition duration-200 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-[0.99]",
          className,
        )}
      >
        {cabecera ?? (
          <>
            {icono && (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                {icono}
              </span>
            )}
            <span className="min-w-0 flex-1 text-sm font-medium">{titulo}</span>
            {resumen}
          </>
        )}
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground transition-transform motion-safe:group-hover:translate-x-0.5"
          aria-hidden
        />
      </button>

      <dialog
        ref={ref}
        aria-labelledby={id}
        onClick={(e) => {
          if (e.target === e.currentTarget) cerrar();
        }}
        className="modal-animado m-auto max-h-[85vh] w-[min(92vw,44rem)] overflow-y-auto rounded-2xl border border-border bg-card p-0 text-left text-foreground shadow-md backdrop:bg-black/50"
      >
        <div className="px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <h2 id={id} className="text-base font-semibold tracking-tight">
              {titulo}
            </h2>
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar"
              className="-mr-1.5 -mt-1 flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <div className="mt-5">{children}</div>
        </div>
      </dialog>
    </>
  );
}
