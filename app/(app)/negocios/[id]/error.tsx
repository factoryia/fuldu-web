"use client";

import { useEffect } from "react";
import { RefreshCw, ServerCrash } from "lucide-react";

import { Button } from "@/components/ui/button";
import { textoDeError } from "@/lib/errores";

/**
 * Frontera de error de la ficha.
 *
 * Distinguia tres casos -backend caido, 403, y el resto- leyendo el texto de
 * `error.message`. En produccion no se puede: Next censura el mensaje de un
 * error de servidor, asi que las tres ramas colapsaban siempre en la ultima.
 * Ahora hay un solo camino, que es el que de verdad se pintaba. El 404 no
 * llega aqui: lo atiende `not-found.tsx`.
 */
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Fallo cargando la ficha del negocio:", error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
      <div className="flex size-11 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/8">
        <ServerCrash className="size-5 text-destructive" aria-hidden />
      </div>

      <div className="space-y-1">
        <h2 className="font-medium">No se pudo cargar la ficha</h2>
        <p className="text-sm text-muted-foreground">{textoDeError(error)}</p>
      </div>

      <Button variant="outline" onClick={retry}>
        <RefreshCw aria-hidden />
        Reintentar
      </Button>
    </div>
  );
}
