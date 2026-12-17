"use client";

import { useEffect } from "react";
import { RefreshCw, ServerCrash } from "lucide-react";

import { Button } from "@/components/ui/button";
import { textoDeError } from "@/lib/errores";

/**
 * Frontera de error del segmento. Cubre el caso mas probable en desarrollo:
 * el backend Java no esta levantado.
 *
 * Un fallo de la propia consulta no llega hasta aqui: la pagina lo pinta dentro
 * de la pantalla para que los filtros sigan a mano.
 */
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Fallo cargando el registro de accesos de plataforma:", error);
  }, [error]);


  return (
    <div className="mx-auto flex min-h-0 max-w-md flex-1 flex-col items-center gap-4 overflow-y-auto px-4 py-20 text-center sm:px-5 lg:px-6">
      <div className="flex size-11 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/8">
        <ServerCrash className="size-5 text-destructive" aria-hidden />
      </div>

      <div className="space-y-1">
        <h2 className="font-medium">
          No se pudo cargar el registro de accesos
        </h2>
        <p className="text-sm text-muted-foreground">
          {textoDeError(error)}
        </p>
      </div>

      <Button variant="outline" onClick={retry}>
        <RefreshCw aria-hidden />
        Reintentar
      </Button>
    </div>
  );
}
