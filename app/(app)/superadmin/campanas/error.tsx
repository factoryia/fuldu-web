"use client";

import { useEffect } from "react";
import { RefreshCw, ServerCrash } from "lucide-react";

import { Button } from "@/components/ui/button";
import { textoDeError } from "@/lib/errores";

/**
 * Frontera de error del segmento. Cubre el backend caido, el 403 (la sesion ya
 * no es de un superadministrador activo) y una configuracion que no se puede
 * leer: el panel no inventa una. Mientras tanto las campanas quedan cerradas.
 */
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Fallo cargando la configuracion de campanas:", error);
  }, [error]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <div className="flex size-11 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/8">
        <ServerCrash className="size-5 text-destructive" aria-hidden />
      </div>

      <div className="space-y-1">
        <h2 className="font-medium">No se pudo cargar la configuracion de campanas</h2>
        <p className="text-sm text-muted-foreground">{textoDeError(error)}</p>
        <p className="text-sm text-muted-foreground">
          Mientras no se pueda leer, ninguna campana envia ni se puede confirmar.
        </p>
      </div>

      <Button variant="outline" onClick={retry}>
        <RefreshCw aria-hidden />
        Reintentar
      </Button>
    </div>
  );
}
