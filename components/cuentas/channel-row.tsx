"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";

import { AgenteDelCanal, QuienContesta } from "./agente-del-canal";
import type { AgentChannel } from "@/types";

import { Alert } from "@/components/ui/alert";
import { TODO_EN_CANALES, type PuedeEnCanales } from "@/components/cuentas/permisos-de-canales";
import { DisconnectChannel } from "./disconnect-channel";

/**
 * Una bandeja conectada, con su boton de desconectar.
 *
 * <b>El permiso se avisa aqui.</b> Un token de Meta que vence -o que revocan-
 * no avisa a nadie: los mensajes dejan de llegar y la pantalla seguia diciendo
 * "Activo". Por eso la etiqueta tiene tres estados y no uno.
 */
export function ChannelRow({
  businessId,
  channelId,
  logo,
  titulo,
  detalle,
  tokenVencido = false,
  diasParaVencer = null,
  agentEnabled,
  agentes,
  provider,
  puede = TODO_EN_CANALES,
}: {
  puede?: PuedeEnCanales;
  businessId: string;
  channelId: string;
  logo: string;
  titulo: string;
  detalle: string;
  tokenVencido?: boolean;
  /** Null cuando no vence o no se sabe. Se avisa desde quince dias antes. */
  diasParaVencer?: number | null;
  /** Undefined = esta fila no ofrece el interruptor del agente. */
  agentEnabled?: boolean;
  /** Los agentes encendidos del negocio, para decir CUAL contesta. */
  agentes?: { id: string; name: string; channel: AgentChannel | null }[];
  /** Por donde entra este canal: INSTAGRAM, FACEBOOK, META, YCLOUD. */
  provider: string;
}) {
  const porVencer = !tokenVencido && diasParaVencer !== null && diasParaVencer <= 15;
  const [error, setError] = useState<string | null>(null);

  return (
    <li className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <img src={logo} alt="" width={20} height={20} className="size-5 rounded-md" />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{titulo}</p>
          <p className="text-xs text-muted-foreground">{detalle}</p>
        </div>

        {tokenVencido ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">
            <AlertTriangle className="size-3.5" aria-hidden />
            Permiso vencido
          </span>
        ) : porVencer ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-600 dark:text-amber-400">
            <Clock className="size-3.5" aria-hidden />
            {diasParaVencer! <= 0 ? "Vence hoy" : `Vence en ${diasParaVencer} dias`}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-3.5" aria-hidden />
            Activo
          </span>
        )}

        {agentEnabled !== undefined && puede.cambiar && (
          <AgenteDelCanal
            businessId={businessId}
            channelId={channelId}
            encendido={agentEnabled}
            agentes={agentes}
          />
        )}

        {puede.quitar && <DisconnectChannel businessId={businessId} channelId={channelId} onError={setError} />}
      </div>

      {agentEnabled && agentes !== undefined && (
        <div className="border-t border-border px-4 py-2.5">
          <QuienContesta provider={provider} encendido={agentEnabled} agentes={agentes} />
        </div>
      )}

      {(tokenVencido || porVencer) && (
        <div className="border-t border-border p-4">
          <Alert variant={tokenVencido ? "error" : "warning"}>
            {tokenVencido
              ? "Meta ya no acepta el permiso de esta cuenta: no entran mensajes ni comentarios, y lo que se envie va a fallar. Vuelve a conectarla con el boton de arriba."
              : "El permiso de esta cuenta esta por vencer. Cuando venza dejan de llegar los mensajes y los comentarios, sin aviso: vuelve a conectarla antes."}
          </Alert>
        </div>
      )}

      {error && (
        <div className="border-t border-border p-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}
    </li>
  );
}
