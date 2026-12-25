"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

import { AuthButton } from "@/components/auth/auth-button";
import { AuthScreen } from "@/components/auth/auth-screen";
import { esVersionVieja, recargarPorVersionVieja } from "@/lib/errores";

/**
 * Red de seguridad de entrar, registrarse y recuperar la clave.
 *
 * Sin ella, un corte en cualquiera de esos formularios llegaba hasta
 * global-error, que cambia la pagina entera por una sin marca ni salida.
 */
export default function AuthError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    if (esVersionVieja(error)) {
      recargarPorVersionVieja();
      return;
    }
    Sentry.captureException(error);
  }, [error]);

  return (
    <AuthScreen title="No pudimos conectar" lead="Puede ser un corte de unos segundos. Recarga la página y vuelve a intentarlo.">
      <AuthButton type="button" onClick={() => window.location.reload()}>
        Recargar la página
      </AuthButton>
    </AuthScreen>
  );
}
