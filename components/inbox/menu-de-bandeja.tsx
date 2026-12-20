"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleEllipsis, RefreshCw } from "lucide-react";

export const INBOX_SELECCIONAR = "inbox-seleccionar";

export const FILA_DE_MENU =
  "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition-colors hover:bg-foreground/5 disabled:opacity-50";

/**
 * El boton de "..." de la lista, como en la app. Lo de dentro se esconde y no se
 * desmonta: el dialogo de redactar vive ahi.
 */
export function MenuDeBandeja({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  return (
    <div ref={caja} className="relative">
      <button
        type="button"
        aria-label="Opciones de la bandeja"
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
        className="flex size-8 items-center justify-center rounded-full text-[#3988e5] transition-colors hover:bg-foreground/5"
      >
        <CircleEllipsis className="size-[18px]" strokeWidth={1.5} aria-hidden />
      </button>
      <div
        className={
          abierto
            ? "absolute right-0 top-9 z-40 w-60 rounded-xl border border-border bg-popover p-1.5 shadow-md"
            : "hidden"
        }
      >
        {children}
        <button
          type="button"
          className={FILA_DE_MENU}
          onClick={() => {
            window.dispatchEvent(new Event(INBOX_SELECCIONAR));
            setAbierto(false);
          }}
        >
          <CheckCircle2 className="size-4" strokeWidth={1.5} aria-hidden />
          Seleccionar chats
        </button>
        <button
          type="button"
          className={FILA_DE_MENU}
          onClick={() => {
            router.refresh();
            setAbierto(false);
          }}
        >
          <RefreshCw className="size-4" strokeWidth={1.5} aria-hidden />
          Actualizar
        </button>
      </div>
    </div>
  );
}
