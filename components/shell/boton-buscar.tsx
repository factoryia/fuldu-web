"use client";

import { Search } from "lucide-react";

import { abrirBuscador } from "@/lib/buscador";

/** El buscador de acciones en el celular, donde no hay Ctrl+K. */
export function BotonBuscar() {
  return (
    <button
      type="button"
      onClick={abrirBuscador}
      aria-label="Buscar o pedir algo"
      className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      <Search className="size-4" aria-hidden />
    </button>
  );
}
