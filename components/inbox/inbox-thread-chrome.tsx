"use client";

import { useInboxCatalog } from "./inbox-catalog";
import { ReplyBox } from "./reply-box";
import { TagPicker } from "./tag-picker";
import { conversationCanal } from "@/lib/cuentas";
import { describirCanal, remitenteDelHilo } from "@/lib/inbox-canal";
import { asuntoDeRespuesta } from "@/lib/format";
import { estadoVentanaWhatsApp } from "@/lib/whatsapp-window";
import type { Conversation, Message, Tag } from "@/types";
import { WhatsAppWindowBanner } from "./whatsapp-window-banner";

/**
 * Etiquetas del hilo, con el catalogo del layout (no se pide otra vez al
 * cambiar de chat).
 */
export function InboxTagPicker({
  conversationId,
  selected,
}: {
  conversationId: string;
  selected: Tag[];
}) {
  const { tags } = useInboxCatalog();
  return <TagPicker conversationId={conversationId} all={tags} selected={selected} />;
}

/**
 * Caja de respuesta con plantillas, documentos y canales del layout.
 */
export function InboxReplyBox({
  conversation,
  messages,
  businessId,
}: {
  conversation: Conversation;
  messages: Message[];
  businessId: string | null;
}) {
  const { templates, documents, channels } = useInboxCatalog();
  const correo = conversationCanal(conversation) === "gmail";
  const ventana = estadoVentanaWhatsApp(conversation);

  return (
    <div>
      <WhatsAppWindowBanner conversation={conversation} />
      <ReplyBox
        conversationId={conversation.id}
        businessId={businessId}
        templates={templates}
        documents={documents}
        ventanaCerrada={ventana === "cerrada"}
        correo={
          correo
            ? {
                para: conversation.contactRef,
                asunto: asuntoDeRespuesta(messages),
                remitente: remitenteDelHilo(conversation, channels),
              }
            : undefined
        }
        canal={{
          etiqueta: describirCanal(conversation),
          varios: channels.filter((c) => c.provider === "YCLOUD" || c.provider === "META").length > 1,
        }}
      />
    </div>
  );
}
