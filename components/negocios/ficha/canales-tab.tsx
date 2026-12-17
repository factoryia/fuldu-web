"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, PlugZap, Unplug } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ProviderBadge } from "@/components/negocios/provider-badge";
import { Dato, Fecha } from "@/components/negocios/ficha/dato";
import { disconnectChannelFromProfileAction } from "@/lib/actions/plataforma";
import { PROVIDER_LABEL, type ChannelHealth, type ProfileChannel } from "@/types";

/**
 * Por donde recibe el negocio, y cual de sus canales esta fallando.
 *
 * Los desconectados siguen en la lista a proposito: "el WhatsApp se cayo el
 * martes" es media respuesta de soporte, y esconderlos la borra. Vienen ya
 * ordenados del mas sano al mas roto desde el backend.
 */
export function CanalesTab({
  businessId,
  canales,
}: {
  businessId: string;
  canales: ProfileChannel[];
}) {
  const [error, setError] = useState<string | null>(null);

  if (canales.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card">
        <EmptyState
          icon={PlugZap}
          title="Sin canales"
          description="Este negocio nunca conecto un canal, asi que no ha podido recibir un solo mensaje. Lo conecta el dueno desde sus Ajustes."
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/8 px-3.5 py-2.5 text-sm text-destructive">
          {error}
        </p>
      )}

      {canales.map((canal) => (
        <Canal
          key={canal.id}
          businessId={businessId}
          canal={canal}
          onError={setError}
        />
      ))}
    </div>
  );
}

function Canal({
  businessId,
  canal,
  onError,
}: {
  businessId: string;
  canal: ProfileChannel;
  onError: (mensaje: string) => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [quitando, quitar] = useTransition();

  const nombre = PROVIDER_LABEL[canal.provider];

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <ProviderBadge provider={canal.provider} />
            <SaludBadge health={canal.health} />
          </div>
          <p className="truncate font-mono text-xs text-muted-foreground">
            {canal.accountRef ?? "sin cuenta"}
            {canal.senderRef && canal.senderRef !== canal.accountRef && (
              <span className="ml-2">· {canal.senderRef}</span>
            )}
          </p>
        </div>

        {canal.health !== "DESCONECTADO" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmando(true)}
          >
            <Unplug aria-hidden />
            Desconectar
          </Button>
        )}
      </div>

      {canal.health === "CREDENCIAL_RECHAZADA" && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/8 px-3 py-2 text-xs">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[var(--warning)]" aria-hidden />
          <span>
            El proveedor rechazo la credencial guardada. La conexion figura activa pero
            no entra nada por aqui hasta que el dueno la vuelva a autorizar desde sus
            Ajustes.
          </span>
        </p>
      )}

      <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Dato label="Conectado">
          <Fecha iso={canal.connectedAt} />
        </Dato>
        <Dato label="Ultimo mensaje">
          <Fecha iso={canal.lastMessage} nunca="Nunca paso un mensaje" />
        </Dato>
        {canal.health === "DESCONECTADO" ? (
          <Dato label="Desconectado">
            <Fecha iso={canal.disconnectedAt} />
          </Dato>
        ) : (
          <Dato label="Credencial rechazada">
            <Fecha iso={canal.credentialRejectedAt} nunca="No" />
          </Dato>
        )}
      </dl>

      {confirmando && (
        <Dialog
          title={`Desconectar ${nombre}?`}
          description={
            /* Se nombra el canal y la cuenta: en un negocio con dos numeros o
               dos buzones, "desconectar el canal" no dice cual. */
            `Se desconectara ${nombre}${canal.accountRef ? ` (${canal.accountRef})` : ""}. ` +
            "El negocio dejara de recibir y de responder por ahi hasta que lo vuelva a conectar."
          }
          onClose={() => setConfirmando(false)}
        >
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Las conversaciones que entraron por este canal se conservan enteras: la
              conexion se marca, no se borra. La cuenta del proveedor tampoco se toca.
            </p>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmando(false)}
                disabled={quitando}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                loading={quitando}
                onClick={() =>
                  quitar(async () => {
                    const r = await disconnectChannelFromProfileAction(businessId, canal.id);
                    setConfirmando(false);
                    if (r.error) onError(r.error);
                  })
                }
              >
                Si, desconectar
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}

/**
 * El estado del canal en una etiqueta.
 *
 * Tres y no dos: un canal con la credencial rechazada figura como conectado
 * -nadie lo apago- y sin embargo no entra nada por el. Pintarlo verde seria
 * repetirle al cliente la misma mentira que ya vio en su pantalla.
 */
function SaludBadge({ health }: { health: ChannelHealth }) {
  const MAPA = {
    CONECTADO: { label: "Conectado", variant: "success", Icon: CheckCircle2 },
    CREDENCIAL_RECHAZADA: { label: "Credencial rechazada", variant: "warning", Icon: AlertTriangle },
    DESCONECTADO: { label: "Desconectado", variant: "danger", Icon: Unplug },
  } as const;

  const { label, variant, Icon } = MAPA[health];
  return (
    <Badge variant={variant}>
      <Icon className="size-3" aria-hidden />
      {label}
    </Badge>
  );
}
