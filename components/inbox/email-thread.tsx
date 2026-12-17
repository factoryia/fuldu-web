"use client";

import { useState } from "react";
import { Bot, ChevronDown, StickyNote } from "lucide-react";

import { emailDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { EmailHtml } from "./email-html";
import { EmailPlain } from "./email-plain";
import type { Message } from "@/types";
import { useEnvioOptimista } from "./envio-optimista";

/**
 * El hilo de un correo, como Gmail u Outlook: una carta abierta y las
 * anteriores plegadas. Abrir todas a la vez es perderse en pies de pagina.
 */
export function EmailThread({
  messages: delServidor,
  contactName,
  contactEmail,
}: {
  messages: Message[];
  contactName: string;
  contactEmail: string;
}) {
  // Lo que va en camino se pinta ya, igual que en el chat.
  const messages = useEnvioOptimista()?.mensajes ?? delServidor;

  const ultimo = [...messages].reverse().find((m) => !m.internal)?.id;
  const [abiertos, setAbiertos] = useState<Set<string>>(
    () => new Set(ultimo ? [ultimo] : []),
  );

  function toggle(id: string) {
    setAbiertos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col py-2">
      {messages.map((m) =>
        m.internal ? (
          <Nota key={m.id} mensaje={m} />
        ) : (
          <Carta
            key={m.id}
            mensaje={m}
            contactName={contactName}
            contactEmail={contactEmail}
            abierta={abiertos.has(m.id)}
            onToggle={() => toggle(m.id)}
          />
        ),
      )}
    </div>
  );
}

function Carta({
  mensaje,
  contactName,
  contactEmail,
  abierta,
  onToggle,
}: {
  mensaje: Message;
  contactName: string;
  contactEmail: string;
  abierta: boolean;
  onToggle: () => void;
}) {
  const saliente = mensaje.direction === "OUTBOUND";
  const de = saliente
    ? mensaje.authorType === "AI"
      ? "Agente"
      : "Tu"
    : contactName;
  const correo = saliente ? null : contactEmail;
  const snippet = (mensaje.content ?? "").replace(/\s+/g, " ").trim();

  return (
    <article
      className={cn(
        "border-b border-border last:border-b-0",
        abierta && "pb-1",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={abierta}
        className={cn(
          "flex w-full items-center gap-3 px-1 py-2.5 text-left transition-colors hover:bg-accent/50",
          abierta && "pb-3",
        )}
      >
        {mensaje.authorType === "AI" ? (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-badge-brand text-badge-brand-foreground">
            <Bot className="size-3.5" strokeWidth={1.8} aria-hidden />
          </span>
        ) : (
          <Avatar name={de} size={32} />
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate text-sm font-medium">{de}</span>
            <time
              dateTime={mensaje.createdAt}
              className="shrink-0 text-[11px] text-muted-foreground"
            >
              {emailDateTime(mensaje.createdAt)}
            </time>
          </span>
          {abierta ? (
            correo && (
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                {correo}
              </span>
            )
          ) : (
            <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">
              {snippet || mensaje.subject || "Sin texto"}
            </span>
          )}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-subtle transition-transform",
            abierta && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {abierta && (
        <div className="px-1 pb-5">
          {mensaje.subject && (
            <p className="mb-3 text-sm font-medium">{mensaje.subject}</p>
          )}
          {mensaje.htmlBody ? (
            <EmailHtml html={mensaje.htmlBody} />
          ) : (
            <EmailPlain texto={mensaje.content ?? ""} />
          )}
        </div>
      )}
    </article>
  );
}

function Nota({ mensaje }: { mensaje: Message }) {
  return (
    <aside className="my-2 flex gap-2.5 rounded-xl border border-dashed border-badge-brand-foreground/40 bg-badge-brand px-4 py-3 text-badge-brand-foreground">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-badge-brand text-badge-brand-foreground">
        <StickyNote className="size-3.5" strokeWidth={1.8} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-[0.06em] opacity-70">
          Nota privada
        </p>
        <p className="mt-0.5 whitespace-pre-wrap break-words text-sm">{mensaje.content}</p>
        <time dateTime={mensaje.createdAt} className="mt-1 block text-[11px] opacity-60">
          {emailDateTime(mensaje.createdAt)}
        </time>
      </div>
    </aside>
  );
}
