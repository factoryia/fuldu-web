"use client";

import { useEffect, useState } from "react";
import { Paperclip } from "lucide-react";

import { pqrsAttachmentsAction } from "@/lib/actions/pqrs";
import {
  esSticker,
  MessageAttachment,
  tituloTranscripcion,
} from "@/components/inbox/message-attachment";
import type { Message } from "@/types";
import { fechaCorta } from "./estado";

/**
 * Los archivos que el cliente mando en el chat del que salio el caso.
 *
 * En una queja, lo que prueba lo que paso casi nunca esta escrito: es la foto
 * del plato, el pantallazo del cobro doble o la nota de voz. Estaban
 * guardados desde el primer dia y solo se veian abriendo la conversacion en la
 * bandeja, asi que quien gestionaba el caso tenia que ir a buscarlos a otra
 * pantalla o resolver sin mirarlos.
 *
 * Se piden al abrir el detalle y no con la lista: las URLs van firmadas y
 * caducan a los minutos, asi que traerlas antes las dejaria muertas para
 * cuando alguien despliegue el caso.
 *
 * Mientras cargan no se pinta nada. La mayoria de los casos no traen archivos,
 * y un titulo que aparece para desaparecer medio segundo despues se lee como
 * un error de la pantalla.
 */
export function PqrsAttachments({
  businessId,
  caseId,
}: {
  businessId: string;
  caseId: string;
}) {
  const [archivos, setArchivos] = useState<Message[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    pqrsAttachmentsAction(businessId, caseId).then((r) => {
      // El detalle se cierra mientras la peticion vuelve: sin esto, React
      // avisa de una actualizacion sobre algo que ya no esta en pantalla.
      if (!vigente) return;
      if (r.error) setError(r.error);
      else setArchivos(r.files ?? []);
    });
    return () => {
      vigente = false;
    };
  }, [businessId, caseId]);

  if (error) {
    return <p className="text-xs text-destructive">{error}</p>;
  }

  // Nada que mostrar tampoco cuando el chat existe pero no tuvo archivos: un
  // "sin archivos" en cada caso es una linea de ruido en la mayoria de ellos.
  if (!archivos || archivos.length === 0) return null;

  return (
    <section className="space-y-2">
      <h3 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Paperclip className="size-3 shrink-0" aria-hidden />
        {archivos.length === 1
          ? "1 archivo que mando el cliente"
          : `${archivos.length} archivos que mando el cliente`}
      </h3>

      <ul className="grid gap-3 sm:grid-cols-2">
        {archivos.map((m) => (
          <li
            key={m.id}
            className="min-w-0 space-y-1.5 rounded-xl border border-border bg-card p-2"
          >
            {/* Siempre hay adjunto -el backend solo devuelve mensajes que lo
                traen-, pero el tipo lo admite nulo y no se fuerza. */}
            {m.attachment && (
              <MessageAttachment attachment={m.attachment} outgoing={false} />
            )}

            {/* El pie de foto es opcional: en WhatsApp un mensaje puede ser
                solo el archivo. */}
            {m.content && (
              <p className="whitespace-pre-wrap break-words text-xs">{m.content}</p>
            )}

            {m.transcript && !esSticker(m.attachment) && (
              <div className="border-t border-border pt-1.5">
                <p className="text-[10px] uppercase tracking-[0.06em] text-subtle">
                  {tituloTranscripcion(m.attachment?.type)}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-muted-foreground">
                  {m.transcript}
                </p>
              </div>
            )}

            <p className="text-[11px] text-muted-foreground">{fechaCorta(m.createdAt)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
