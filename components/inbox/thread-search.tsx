"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Buscar dentro de la conversacion abierta.
 *
 * Lo buscado viaja en la URL, como los filtros de la bandeja: asi el hilo
 * filtrado -que lo pinta otro componente, mas abajo- no necesita compartir
 * estado con este boton, y el resultado sobrevive a un refresco.
 */
export function ThreadSearch() {
  const router = useRouter();
  const params = useSearchParams();
  const buscado = params.get("buscar") ?? "";

  const [abierto, setAbierto] = useState(buscado !== "");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (abierto) input.current?.focus();
  }, [abierto]);

  function buscar(texto: string) {
    const siguientes = new URLSearchParams(params.toString());
    if (texto.trim()) siguientes.set("buscar", texto);
    else siguientes.delete("buscar");
    // replace y no push: buscar dentro de un chat no es navegar, y con push
    // el boton de atras tendria que deshacer letra por letra.
    router.replace(`?${siguientes}`, { scroll: false });
  }

  function cerrar() {
    setAbierto(false);
    if (buscado) buscar("");
  }

  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        title="Buscar en la conversacion"
        className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <Search className="size-[18px]" strokeWidth={1.7} aria-hidden />
        <span className="sr-only">Buscar en la conversacion</span>
      </button>
    );
  }

  return (
    <div className={cn("flex h-9 items-center gap-1 rounded-lg border border-border bg-background px-2")}>
      <Search className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden />
      <input
        ref={input}
        defaultValue={buscado}
        onChange={(e) => buscar(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && cerrar()}
        placeholder="Buscar en el chat"
        aria-label="Buscar en la conversacion"
        className="w-36 bg-transparent text-sm outline-none placeholder:text-muted-foreground sm:w-48"
      />
      <button type="button" onClick={cerrar} aria-label="Cerrar la busqueda"
              className="text-muted-foreground hover:text-foreground">
        <X className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}
