"use client";

import { useState, useTransition } from "react";

import { startEmailOauthAction } from "@/lib/actions/email-oauth";
import type { ProveedorCorreo } from "@/lib/complementos";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { TODO_EN_CANALES, type PuedeEnCanales } from "@/components/cuentas/permisos-de-canales";
import { DisconnectChannel } from "@/components/cuentas/disconnect-channel";

/**
 * Lo que se hace con el correo desde la ficha: conectar, abrir o quitar.
 *
 * No hay clave de aplicacion aqui. El buzon se autoriza en el dialogo de
 * Google o de Microsoft; la contrasena no pasa por Mezzi.
 */
export function CorreoAcciones({
  businessId,
  channelId,
  proveedor,
  conectado,
  disponible,
  puede = TODO_EN_CANALES,
}: {
  businessId: string;
  channelId: string | null;
  proveedor: ProveedorCorreo;
  conectado: boolean;
  disponible: boolean;
  /** Conectar es POST_CANALES y desconectar DELETE_CANALES (permisos v2). */
  puede?: PuedeEnCanales;
}) {
  const [abriendo, setAbriendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, arrancar] = useTransition();

  function conectar() {
    setError(null);
    setAbriendo(true);
    arrancar(async () => {
      const r = await startEmailOauthAction(businessId, proveedor);
      if (r.url) {
        window.location.href = r.url;
        return;
      }
      setError(r.error ?? "No se pudo abrir el dialogo.");
      setAbriendo(false);
    });
  }

  if (conectado && channelId) {
    return (
      <div className="flex flex-col items-end gap-2">
        <div className="flex flex-wrap items-center justify-end gap-2">
          {puede.quitar && <DisconnectChannel businessId={businessId} channelId={channelId} onError={setError} />}
          <ButtonLink href="/inbox?canal=gmail" className="rounded-full">
            Abrir en Chats
          </ButtonLink>
        </div>
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    );
  }

  if (!puede.crear) return null;

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        type="button"
        className="rounded-full"
        loading={abriendo}
        disabled={abriendo || !disponible}
        onClick={conectar}
      >
        Conectar
      </Button>
      {error && (
        <div className="max-w-sm">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
    </div>
  );
}
