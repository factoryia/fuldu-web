"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { decodificarHtml, inboxTime } from "@/lib/format";
import { AvatarContacto } from "./avatar-contacto";
import { ChannelBadge } from "./channel-badge";
import { DeliveryTicks } from "./delivery-ticks";
import { conversationCanal } from "@/lib/cuentas";
import { conversationHref } from "@/lib/inbox-nav";
import type { Conversation } from "@/types";
import { InboxCheck } from "./inbox-check";
import { RowContextMenu } from "./row-context-menu";
import { PriorityChip } from "./priority-chip";
import { HandledBy } from "./handled-by";


/** Cuantas etiquetas caben en una fila sin comerse el mensaje. */
const MAX_ETIQUETAS = 2;

/**
 * Una fila de la lista de conversaciones.
 *
 * NO lleva clip de adjuntos ni estrella de favorito, aunque el diseno de
 * referencia los muestra: no hay nada detras de ninguno de los dos. `Message`
 * solo guarda texto, y no existe el concepto de favorito. Un clip que aparece
 * siempre no informa de nada, y una estrella que no recuerda nada al recargar
 * es peor que no tenerla.
 *
 * El punto sobre el avatar si es real: marca los hilos donde la ultima palabra
 * fue del cliente, es decir, donde alguien debe una respuesta.
 *
 * Es cliente por dos razones, las dos de la URL: saber cual esta abierta -un
 * layout de servidor no ve los parametros de su ruta hija, asi que la fila lo
 * lee de la ruta- y arrastrar el filtro de la lista al hilo, para que abrir una
 * conversacion archivada no devuelva la lista a "Todas".
 */
export function ConversationRow({
  conversation,
  currentUserId,
  canDelete,
  teamNames,
  aiActive,
  selected,
  onToggle,
  modoSeleccion = false,
}: {
  conversation: Conversation;
  currentUserId: string;
  canDelete: boolean;
  teamNames: Record<string, string>;
  /** Si a ESTE chat le contesta un agente solo: depende de su canal. */
  aiActive: boolean;
  selected: boolean;
  onToggle: (id: string, shift: boolean) => void;
  /** Hay algo seleccionado en la lista: entonces todas las casillas se quedan a la vista. */
  modoSeleccion?: boolean;
}) {
  const active = usePathname() === `/inbox/${conversation.id}`;
  const params = useSearchParams();

  // Posicion del menu contextual. null = cerrado.
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);

  const esperaRespuesta = conversation.status === "OPEN" && conversation.unread;

  // Los hilos ya leidos llegan en cero; los viejos, sin el campo.
  const sinLeer = conversation.unreadCount ?? 0;

  const preview = decodificarHtml(
    conversation.lastMessagePreview ??
      (conversation.status === "RESOLVED" ? "Conversacion resuelta" : "Sin mensajes todavia"),
  );

  // La casilla se queda fija solo cuando de verdad se esta seleccionando. El
  // resto del tiempo aparece al pasar el raton, encima del avatar: ocupaba 34
  // px en cada fila para algo que casi nunca se usa, y era parte de lo que
  // hacia ver la lista amontonada.
  const casillaFija = modoSeleccion || selected;

  return (
    <li className="group relative flex items-center">
      <span
        className={cn(
          "absolute left-3 z-10 transition-opacity",
          casillaFija ? "opacity-100" : "pointer-events-none opacity-0 focus-within:opacity-100",
        )}
      >
        <InboxCheck
          checked={selected}
          onToggle={(shift) => onToggle(conversation.id, shift)}
          aria-label={
            selected
              ? `Quitar ${conversation.displayName}`
              : `Seleccionar ${conversation.displayName}`
          }
        />
      </span>
      <Link
        href={conversationHref(conversation.id, params)}
        onContextMenu={(e) => {
          // Se sustituye el menu del navegador a proposito: sobre una fila de
          // bandeja, "Abrir en pestana nueva" sirve de poco y lo que la gente
          // busca es archivar o asignar sin entrar.
          e.preventDefault();
          setMenu({ x: e.clientX, y: e.clientY });
        }}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex min-h-[60px] min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 transition-colors",
          // El relleno de la seleccion es muy suave a proposito; el anillo es
          // lo que la separa de un simple hover sin subir el contraste.
          active
            ? "bg-foreground/[0.07]"
            : selected
              ? "bg-primary/6"
              : "hover:bg-foreground/[0.04]",
        )}
      >
        {/* El avatar cede su sitio a la casilla: asi no hay que reservarle
            espacio aparte y la fila no salta al pasar el raton. */}
        <span
          className={cn(
            "relative shrink-0 transition-opacity",
            casillaFija && "opacity-0",
          )}
        >
          <AvatarContacto
            name={conversation.displayName}
            photoUrl={conversation.contactPhotoUrl}
            size={40}
          />
          <ChannelBadge canal={conversationCanal(conversation)} />
          {esperaRespuesta && (
            <span
              className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-card bg-[#3988e5]"
              aria-label="Espera respuesta"
            />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
          <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
            <span
              className={cn(
                "truncate text-[13px]",
                esperaRespuesta ? "font-bold" : "font-semibold",
              )}
            >
              {conversation.displayName}
            </span>
            <PriorityChip prioridad={conversation.priority} />
          </span>
            <span className="flex shrink-0 items-center gap-1.5">
              {/* La app no lo pinta en la lista: aqui sale al pasar el raton. */}
              <span className="hidden group-hover:contents">
                <HandledBy
                  conversation={conversation}
                  currentUserId={currentUserId}
                  teamNames={teamNames}
                  aiActive={aiActive}
                />
              </span>
              {/*
                Cuantos mensajes del cliente esperan, como en WhatsApp. Solo
                con dos o mas: con uno, el punto del avatar ya lo dice y el
                numero seria ruido en todas las filas.
              */}
              {sinLeer > 1 && (
                <span
                  aria-label={`${sinLeer} mensajes sin leer`}
                  className="inline-flex min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#3988e5] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums"
                >
                  {sinLeer > 99 ? "99+" : sinLeer}
                </span>
              )}

              {/*
                Corta, como en WhatsApp: "16:25", "Ayer", "mar". La relativa
                -"hace 23 minutos"- ocupaba media cabecera y empujaba el nombre
                hasta truncarlo.
              */}
              <time
                dateTime={conversation.lastMessageAt}
                suppressHydrationWarning
                className={cn(
                  "shrink-0 text-[11px] tabular-nums",
                  esperaRespuesta ? "text-[#3988e5]" : "text-muted-foreground",
                )}
              >
                {inboxTime(conversation.lastMessageAt).replace(/ ?([ap])m$/, " $1. m.")}
              </time>
            </span>
          </span>

          <span
            className={cn(
              "mt-0.5 block truncate text-xs",
              esperaRespuesta ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {conversation.lastMessageDirection === "OUTBOUND" && (
              <>
                <DeliveryTicks
                  status={conversation.lastMessageStatus ?? "SENT"}
                  className="mr-0.5 inline-block size-3 -translate-y-px"
                />
              </>
            )}
            {preview}
          </span>

          {/*
            Las etiquetas del chat, como en WhatsApp Business.
            El backend ya las mandaba y nadie las pintaba: se etiquetaba un
            chat y desde la lista no se notaba nada, asi que parecia que la
            etiqueta no se habia guardado. Van debajo del ultimo mensaje y no
            al lado del nombre, que es donde ya compiten la hora, la prioridad
            y quien atiende.
          */}
          {conversation.tags.length > 0 && (
            <span className="mt-1 flex items-center gap-1 overflow-hidden">
              {conversation.tags.slice(0, MAX_ETIQUETAS).map((t) => (
                <span
                  key={t.id}
                  title={t.name}
                  style={{ backgroundColor: `color-mix(in srgb, ${t.color} 14%, transparent)` }}
                  className="inline-flex max-w-[45%] shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none text-foreground/80"
                >
                  <span
                    style={{ backgroundColor: t.color }}
                    className="size-1.5 shrink-0 rounded-full"
                    aria-hidden
                  />
                  <span className="truncate">{t.name}</span>
                </span>
              ))}
              {/* Con mas de dos, el resto se cuenta: la fila no da para mas. */}
              {conversation.tags.length > MAX_ETIQUETAS && (
                <span className="shrink-0 text-[11px] text-subtle">
                  +{conversation.tags.length - MAX_ETIQUETAS}
                </span>
              )}
            </span>
          )}
        </span>
      </Link>

      {menu && (
        <RowContextMenu
          conversation={conversation}
          currentUserId={currentUserId}
          canDelete={canDelete}
          at={menu}
          onClose={() => setMenu(null)}
        />
      )}
    </li>
  );
}
