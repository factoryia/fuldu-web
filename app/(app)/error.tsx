"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { RefreshCw, ServerCrash } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import {
  esVersionVieja,
  recargarPorVersionVieja,
  referenciaDeError,
  textoDeError,
} from "@/lib/errores";

/**
 * Ultima red de seguridad de la zona privada.
 *
 * Es la pantalla que ve alguien cuando el backend se reinicia a mitad de un
 * guardado -un despliegue tarda unos segundos y cualquier peticion de ese rato
 * devuelve 502-. Antes decia "cierra sesion y vuelve a entrar", que para ese
 * caso es un consejo equivocado, y su boton llamaba a `reset`, que repinta sin
 * volver a pedir los datos: el error reaparecia y no quedaba mas remedio que
 * recargar a mano. Con `retry` un corte se arregla en un clic.
 */
export default function AppError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const vieja = esVersionVieja(error);

  useEffect(() => {
    // Una pestana de antes de un despliegue: se recarga sola y no es un error que reportar.
    if (vieja) {
      recargarPorVersionVieja();
      return;
    }
    console.error("Error en la aplicacion:", error);
    Sentry.captureException(error);
  }, [error, vieja]);

  return (
    <div className="overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <div className="flex size-11 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/8">
        <ServerCrash className="size-5 text-destructive" aria-hidden />
      </div>

      <div className="space-y-1">
        <h2 className="font-medium">{vieja ? "Hay una versión nueva de mezzi" : "Algo salio mal"}</h2>
        <p className="text-sm text-muted-foreground">{textoDeError(error)}</p>
        {referenciaDeError(error) && (
          <p className="text-xs text-muted-foreground/70">
            Referencia: {referenciaDeError(error)}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" onClick={vieja ? () => window.location.reload() : retry}>
          <RefreshCw aria-hidden />
          {vieja ? "Recargar la página" : "Reintentar"}
        </Button>
        <ButtonLink href="/login" variant="ghost">
          Ir a iniciar sesion
        </ButtonLink>
      </div>
    </div>
  );
}
