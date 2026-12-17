"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { disconnectChannelAction } from "@/lib/actions/channels";

/**
 * Desconectar una bandeja, preguntando antes.
 *
 * Vive al lado de una fila que la gente pulsa para mirar, y un solo clic no
 * puede dejar al negocio sin recibir. No se usa un modal porque no hay uno en
 * el sistema y traerlo para esto seria mas ruido que ayuda: la confirmacion
 * cabe en la propia fila.
 *
 * La desconexion es suave: la fila del canal se marca, no se borra, y las
 * conversaciones que entraron por el se quedan enteras en la bandeja.
 */
export function DisconnectChannel({
  businessId,
  channelId,
  onError,
}: {
  businessId: string;
  channelId: string;
  onError?: (mensaje: string) => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [quitando, quitar] = useTransition();

  if (!confirmando) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setConfirmando(true)}>
        Desconectar
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">
        Dejaras de recibir por aqui. El historial se queda.
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setConfirmando(false)}
        disabled={quitando}
      >
        Cancelar
      </Button>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={quitando}
        onClick={() =>
          quitar(async () => {
            const r = await disconnectChannelAction(businessId, channelId);
            if (r?.error) {
              onError?.(r.error);
              setConfirmando(false);
            }
          })
        }
      >
        {quitando && <Loader2 className="mr-2 size-3.5 animate-spin" aria-hidden />}
        Si, desconectar
      </Button>
    </div>
  );
}
