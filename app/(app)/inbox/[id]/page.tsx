import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import {
  BackendError,
  getConversation,
  listMessagesPage,
} from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { relativeTime, asuntoDelHilo } from "@/lib/format";
import { inboxHref } from "@/lib/inbox-nav";
import { describirCanal } from "@/lib/inbox-canal";
import { conversationCanal } from "@/lib/cuentas";
import { EmailThread } from "@/components/inbox/email-thread";
import { InboxReplyBox, InboxTagPicker } from "@/components/inbox/inbox-thread-chrome";
import { CargarAnteriores, HiloPaginado } from "@/components/inbox/hilo-paginado";
import { ConversationMenu } from "@/components/inbox/conversation-menu";
import { MarkRead } from "@/components/inbox/mark-read";
import { PriorityChip } from "@/components/inbox/priority-chip";
import { RenameContact } from "@/components/inbox/rename-contact";
import { AgentSwitchLazy } from "@/components/inbox/agent-switch-lazy";
import { ConversationSummary } from "@/components/inbox/conversation-summary";
import { ThreadSearch } from "@/components/inbox/thread-search";
import { ThreadFiltered } from "@/components/inbox/thread-filtered";
import { ScrollToBottom } from "@/components/inbox/scroll-to-bottom";
import { AvatarContacto } from "@/components/inbox/avatar-contacto";
import { Badge } from "@/components/ui/badge";
import { ContactPhone } from "@/components/inbox/contact-phone";
import { ContactUsername } from "@/components/inbox/contact-username";

export default async function ConversationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  /*
    El estado, el filtro, el canal y la busqueda de la lista de la que se
    llego -lo que define esa lista-. La pagina
    no los usa para nada mas: quien decide que se ve a la izquierda sigue siendo
    `InboxPanel`, que los lee de la URL. Aqui solo hacen falta para que la
    salida devuelva a la misma lista.
  */
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, contexto, user, access] = await Promise.all([
    params,
    searchParams,
    getUser(),
    getAccess(),
  ]);

  let conversation, pagina;
  try {
    /*
      Solo conversacion + mensajes. El estado del agente va en Suspense: no
      puede retrasar el hilo. Plantillas/canales viven en el layout.
      25 mensajes: abre mas rapido; el resto se pide al subir.
    */
    [conversation, pagina] = await Promise.all([
      getConversation(id),
      listMessagesPage(id, { limit: 25 }),
    ]);
  } catch (e) {
    // 403 y 404 se tratan igual: no revelar que la conversacion existe si es
    // de otro negocio.
    if (e instanceof BackendError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  const messages = pagina.items;
  const correo = conversationCanal(conversation) === "gmail";

  return (
    <>
      <MarkRead conversationId={conversation.id} />

      <header className="flex min-h-[68px] shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border px-4 py-2 sm:px-5">
        <div className="flex min-w-[200px] flex-1 items-center gap-3">
          {/*
            La salida del hilo en movil, donde el hilo ocupa la pantalla entera
            y la lista no se ve. En escritorio sobra: la lista esta al lado.

            Es un enlace a la bandeja y no un `router.back()` a proposito:
            quien abre `/inbox/{id}` desde un enlace guardado o recarga la
            pagina no tiene a donde volver, y el boton se lo llevaria fuera de
            la aplicacion.

            Vuelve a la lista de la que se salio, no siempre a la de sin
            resolver: un hilo abierto desde Archivadas devuelve a Archivadas.
          */}
          <Link
            href={inboxHref(contexto)}
            aria-label="Volver a la lista de conversaciones"
            className="-ml-2 flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
          >
            <ArrowLeft className="size-[18px]" strokeWidth={1.7} aria-hidden />
          </Link>

          <span className="hidden shrink-0 sm:block">
            {!correo && (
            <AvatarContacto
              name={conversation.displayName}
              photoUrl={conversation.contactPhotoUrl}
              size={40}
            />
          )}
          </span>
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              {correo ? (
                <h2 className="min-w-0 truncate text-[17px] font-semibold">
                  {asuntoDelHilo(messages) ?? conversation.displayName}
                </h2>
              ) : (
                <RenameContact
                  conversationId={conversation.id}
                  displayName={conversation.displayName}
                  contactName={conversation.contactName}
                  contactRef={conversation.contactRef}
                />
              )}
              <span className="hidden 2xl:contents">
                {!correo && conversationCanal(conversation) === "whatsapp" && (
                <ContactPhone
                  contactRef={conversation.contactRef}
                  displayName={conversation.displayName}
                />
              )}
              </span>
              <span className="hidden 2xl:contents">
                {!correo && (
                <ContactUsername
                  usuario={conversation.contactUsername}
                  displayName={conversation.displayName}
                />
              )}
              </span>
              <PriorityChip prioridad={conversation.priority} />
              {conversation.status === "RESOLVED" && <Badge variant="neutral">Resuelta</Badge>}
            </div>
            <p className="truncate text-[13px] text-subtle" data-testid="canal-del-hilo">
              {correo && (
                <span>{conversation.contactRef} · </span>
              )}
              <span>{describirCanal(conversation)} · </span>
              {relativeTime(conversation.lastMessageAt)}
            </p>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {user && !correo && (
            <>
              <ConversationSummary conversationId={conversation.id} />
              <ThreadSearch />
              <span className="mx-1 hidden h-5 w-px bg-border xl:block" aria-hidden />
            </>
          )}

          {user && (
            <>
              {/* Encender o apagar el agente y etiquetar es ordenar el chat: PUT_CHATS (permisos v2). */}
              {!correo && can(access, "PUT_CHATS") && <AgentSwitchLazy conversationId={conversation.id} />}
              {can(access, "PUT_CHATS") && (
                <InboxTagPicker conversationId={conversation.id} selected={conversation.tags} />
              )}
              <ConversationMenu
                conversation={conversation}
                currentUserId={user.userId}
                canDelete={can(access, "DELETE_CHATS")}
                canManage={can(access, "PUT_CHATS")}
                canLearn={can(access, "POST_ESTILO")}
                businessId={user.businessId ?? null}
              />
            </>
          )}
        </div>
      </header>

      {/*
        El hilo y la caja van juntos bajo el mismo envoltorio: lo que se acaba
        de escribir se pinta en el hilo antes de que el servidor conteste, y
        eso solo funciona si los dos miran el mismo sitio. HiloPaginado suma
        ademas las paginas anteriores al subir.
      */}
      <HiloPaginado conversationId={conversation.id} inicial={pagina}>
      <div data-thread-scroll className="flex-1 overflow-y-auto px-5 py-2 scrollbar-none">
        <CargarAnteriores />
        {messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Todavia no hay mensajes en esta conversacion.
          </p>
        ) : correo ? (
          <EmailThread
            messages={messages}
            contactName={conversation.displayName}
            contactEmail={conversation.contactRef}
          />
        ) : (
          <ThreadFiltered
            messages={messages}
            businessId={user?.businessId ?? null}
            canal={conversation.channel}
          />
        )}
        <ScrollToBottom dependency={messages.length} />
      </div>

      <div className="shrink-0 px-5 pb-5 pt-2">
        {can(access, "POST_CHATS") ? (
          <InboxReplyBox
            conversation={conversation}
            messages={messages}
            businessId={user?.businessId ?? null}
          />
        ) : (
          <p className="rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground">
            Puedes leer esta conversacion, pero tu paquete de permisos no incluye responder.
          </p>
        )}
      </div>
      </HiloPaginado>
    </>
  );
}
