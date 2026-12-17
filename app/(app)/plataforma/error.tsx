"use client";

import { useEffect } from "react";
import { RefreshCw, ServerCrash } from "lucide-react";

import { Button } from "@/components/ui/button";
import { textoDeError } from "@/lib/errores";

/**
 * Frontera de error del segmento, igual que la de Negocios. Cubre el caso mas
 * probable en desarrollo: el backend Java no esta levantado.
 */
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Fallo cargando el panel de plataforma:", error);
  }, [error]);


  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 overflow-y-auto px-4 py-20 text-center sm:px-6 lg:px-8">
      <div className="flex size-11 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/8">
        <ServerCrash className="size-5 text-destructive" aria-hidden />
      </div>

      <div className="space-y-1">
        <h2 className="font-medium">
          No se pudo cargar el panel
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
