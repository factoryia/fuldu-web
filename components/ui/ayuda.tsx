"use client";

import { useState } from "react";
import { Info } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";

/** Una explicacion larga guardada tras un icono: se lee solo si se pide. */
export function Ayuda({ titulo, texto }: { titulo: string; texto: string }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        aria-label={`Que es ${titulo}`}
        title={texto}
        className="flex size-7 items-center justify-center rounded-full text-muted-foreground transition hover:bg-accent hover:text-foreground motion-safe:hover:scale-110"
      >
        <Info className="size-4" aria-hidden />
      </button>
      {abierto && (
        <Dialog title={titulo} onClose={() => setAbierto(false)}>
          <p className="text-sm text-muted-foreground">{texto}</p>
        </Dialog>
      )}
    </>
  );
}
