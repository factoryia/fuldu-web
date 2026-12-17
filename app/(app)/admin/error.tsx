"use client";

import { useEffect } from "react";
import { RefreshCw, ServerCrash } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  esVersionVieja,
  recargarPorVersionVieja,
  referenciaDeError,
  textoDeError,
} from "@/lib/errores";

/**
 * Error de la zona Tienda (/admin/*), sin tumbar el resto del panel.
 *
 * Sin este archivo, un fallo al cargar productos o metricas cae en el
 * error.tsx del (app) entero: Marketing, Finanzas y el resto se ven iguales
 * aunque su pagina este bien.
 */
export default function AdminError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const vieja = esVersionVieja(error);

  useEffect(() => {
    if (vieja) {
      recargarPorVersionVieja();
      return;
    }
    console.error("Error en la tienda:", error);
  }, [error, vieja]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
      <div className="flex size-11 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/8">
        <ServerCrash className="size-5 text-destructive" aria-hidden />
      </div>
      <div className="space-y-1">
        <h2 className="font-medium">No se pudo cargar esta pantalla</h2>
        <p className="text-sm text-muted-foreground">{textoDeError(error)}</p>
        {referenciaDeError(error) && (
          <p className="text-xs text-muted-foreground/70">
            Referencia: {referenciaDeError(error)}
          </p>
        )}
      </div>
      <Button variant="outline" onClick={vieja ? () => window.location.reload() : retry}>
        <RefreshCw aria-hidden />
        {vieja ? "Recargar la página" : "Reintentar"}
      </Button>
    </div>
  );
}
