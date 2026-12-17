import { ExternalLink } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button-link";
import { CopyField } from "./copy-field";
import { ProviderDocs } from "./provider-docs";
import { channelOf, optionOf } from "@/lib/channels";
import type { Integration } from "@/types";

/**
 * Lo que queda despues de tener la bandeja.
 *
 * El webhook solo se muestra cuando el cliente trae su propio proveedor
 * (YCloud): ahi a veces hay que pegarlo a mano. Si la bandeja la creamos
 * nosotros en Chatwoot, el webhook ya esta registrado; entregarselo al
 * dueno no sirve para nada y confunde.
 */
export function WhatsAppChannel({ integration }: { integration: Integration }) {
  if (!integration.connected) return null;

  const channel = channelOf(integration);
  const option = optionOf(channel);

  if (channel === "OWN_PROVIDER") {
    return (
      <div className="space-y-4 border-t border-border pt-6">
        <CopyField label="URL del webhook" value={integration.webhookUrl} />
        <p className="text-sm text-muted-foreground">
          La registramos en YCloud al conectar. Si no te aparece, pegala en{" "}
          <strong className="text-foreground">Developers → Webhooks</strong> con los eventos{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">
            whatsapp.inbound_message.received
          </code>{" "}
          y{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">
            whatsapp.smb.message.echoes
          </code>
          .
        </p>
        {/* El segundo evento no es un extra: es lo que trae al hilo lo que
            contestas desde la app de WhatsApp Business. Sin el, esas
            respuestas no aparecen aqui y el chat se lee como si nadie
            hubiera contestado. */}
        <p className="text-sm text-muted-foreground">
          El segundo trae lo que contestes desde la app de WhatsApp Business. Sin el,
          esas respuestas no se ven en la bandeja.
        </p>
        <ProviderDocs docs={option.docs} />
        <ButtonLink href={integration.consoleUrl} target="_blank" rel="noreferrer" variant="outline" size="sm">
          Abrir la consola de YCloud
          <ExternalLink aria-hidden />
        </ButtonLink>
      </div>
    );
  }

  if (!integration.channelPending) return null;

  return (
    <div className="space-y-4 border-t border-border pt-6">
      <Alert variant="info" title="Siguiente paso: enlazar tu numero">
        Tu bandeja ya existe. Para que entren mensajes reales falta crear el
        canal de WhatsApp en Meta
        {channel === "WHATSAPP_COEXISTENCE"
          ? " y activar coexistence al registrar el numero."
          : "."}
      </Alert>

      <div className="space-y-2 text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Que necesitas</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Una cuenta de WhatsApp Business verificada en Meta.</li>
          <li>
            Del panel de Meta: <strong>Phone Number ID</strong>,{" "}
            <strong>Business Account ID</strong> y un <strong>token permanente</strong>.
          </li>
          <li>
            En la consola de tu bandeja: <em>Inboxes → Add Inbox → WhatsApp</em>,{" "}
            <strong>WhatsApp Cloud</strong>.
          </li>
          {channel === "WHATSAPP_COEXISTENCE" && (
            <li>
              Al registrar el numero en Meta, activa <strong>coexistence</strong> para
              seguir usando la app del movil.
            </li>
          )}
        </ul>
      </div>

      <ProviderDocs docs={option.docs} />

      <ButtonLink href={integration.consoleUrl} target="_blank" rel="noreferrer" variant="outline" size="sm">
        Abrir la consola de la bandeja
        <ExternalLink aria-hidden />
      </ButtonLink>
    </div>
  );
}
