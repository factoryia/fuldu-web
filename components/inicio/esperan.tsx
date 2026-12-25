import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MessageSquare } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import { CHANNEL_LOGO, conversationCanal } from "@/lib/cuentas";
import { decodificarHtml, relativeTime } from "@/lib/format";
import type { Conversation } from "@/types";

/**
 * Los chats que esperan a una persona, del mas viejo al mas nuevo.
 *
 * Del mas viejo primero, al reves que la bandeja: aqui la pregunta no es "que
 * paso ultimo" sino "a quien tengo esperando hace mas rato".
 */
export function Esperan({ conversaciones, total }: { conversaciones: Conversation[]; total: number }) {
  return (
    <section className="flex h-full flex-col rounded-xl border border-border bg-card">
      <header className="flex items-center justify-between gap-3 px-5 pb-3 pt-4">
        <div>
          <h2 className="text-sm font-medium">Esperan respuesta</h2>
          <p className="text-xs text-muted-foreground">
            {total === 0 ? "Nadie espera" : `${total} ${total === 1 ? "chat sin leer" : "chats sin leer"}`}
          </p>
        </div>
        <Link href="/inbox" className="inline-flex items-center gap-1 text-xs font-medium hover:underline">
          Ir a chats <ArrowRight className="size-3" aria-hidden />
        </Link>
      </header>

      {conversaciones.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-muted">
            <MessageSquare className="size-4 text-muted-foreground" aria-hidden />
          </span>
          <p className="mt-3 text-sm font-medium">Todo contestado</p>
          <p className="mt-1 text-xs text-muted-foreground">Cuando alguien escriba y nadie le conteste, aparece aqui.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {conversaciones.map((c) => {
            const canal = conversationCanal(c);
            return (
              <li key={c.id}>
                <Link href={`/inbox/${c.id}`} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-muted/50">
                  <span className="relative shrink-0">
                    <Avatar name={c.displayName} size={36} />
                    <Image
                      src={CHANNEL_LOGO[canal]}
                      alt=""
                      width={16}
                      height={16}
                      className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full bg-card p-px"
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{c.displayName}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{relativeTime(c.lastMessageAt)}</span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {c.lastMessagePreview ? decodificarHtml(c.lastMessagePreview) : "Sin mensajes todavia"}
                    </span>
                  </span>
                  {(c.unreadCount ?? 0) > 1 && (
                    <span className="shrink-0 rounded-full bg-primary-solid px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary-foreground tabular-nums">
                      {c.unreadCount}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {total > conversaciones.length && (
        <Link
          href="/inbox"
          className="border-t border-border px-5 py-3 text-center text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          Ver los {total - conversaciones.length} restantes
        </Link>
      )}
    </section>
  );
}
