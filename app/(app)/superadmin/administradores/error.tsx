"use client";

import { useEffect } from "react";
import { RefreshCw, ServerCrash } from "lucide-react";

import { Button } from "@/components/ui/button";
import { textoDeError } from "@/lib/errores";

/**
 * Frontera de error del segmento. Cubre el backend caido y el 403, que aqui
 * significa que la sesion ya no es de un superadministrador activo.
 */
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Fallo cargando los superadministradores:", error);
  }, [error]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <div className="flex size-11 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/8">
        <ServerCrash className="size-5 text-destructive" aria-hidden />
      </div>

      <div className="space-y-1">
        <h2 className="font-medium">No se pudieron cargar los superadministradores</h2>
        <p className="text-sm text-muted-foreground">{textoDeError(error)}</p>
      </div>

      <Button variant="outline" onClick={retry}>
        <RefreshCw aria-hidden />
        Reintentar
      </Button>
    </div>
  );
}
