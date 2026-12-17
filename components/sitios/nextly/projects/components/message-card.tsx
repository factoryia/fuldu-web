"use client";

import { cn } from "@/lib/utils";
import { AlertCircleIcon, ChevronRightIcon, Code2Icon } from "lucide-react";
import type {
  SiteFragmentRef as Fragment,
  SiteMessageRole as MessageRole,
  SiteMessageType as MessageType,
} from "@/types";

/*
  Un mensaje del chat (message-card de Nextly) con el trazo de v0: lo que pide
  el negocio en una burbuja gris a la derecha, lo que contesta la IA como texto
  plano y, si dejo una version, su tarjeta para abrirla.
*/

const UserMessage = ({ content }: { content: string }) => (
  <div className="flex justify-end">
    <div className="max-w-[85%] rounded-xl bg-muted px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words">
      {content}
    </div>
  </div>
);

interface FragmentCardProps {
  fragment: Fragment;
  /** Titulo de la version de la que salio, si no es la anterior del chat. */
  origen?: string | null;
  /** De antes de la continuidad de versiones: no hay como saber si esta completa. */
  puedeEstarIncompleta?: boolean;
  isActiveFragment: boolean;
  onFragmentClick: (fragment: Fragment) => void;
}

const FragmentCard = ({
  fragment,
  origen,
  puedeEstarIncompleta,
  isActiveFragment,
  onFragmentClick,
}: FragmentCardProps) => (
  <button
    type="button"
    aria-pressed={isActiveFragment}
    onClick={() => onFragmentClick(fragment)}
    className={cn(
      "group flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
      isActiveFragment ? "border-foreground/25 bg-accent" : "bg-card hover:bg-accent/60"
    )}
  >
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground">
      <Code2Icon className="size-4" aria-hidden />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-medium">Versión: {fragment.title || "Sin título"}</span>
      <span className="block truncate text-xs text-muted-foreground">
        {isActiveFragment ? "Viéndola ahora" : "Ver esta versión"}
        {origen && ` · Sobre «${origen}»`}
        {puedeEstarIncompleta && " · Puede estar incompleta"}
      </span>
    </span>
    <ChevronRightIcon
      className={cn(
        "size-4 shrink-0 transition-colors",
        isActiveFragment ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
      )}
      aria-hidden
    />
  </button>
);

interface AssistantMessageProps {
  content: string;
  fragment: Fragment | null;
  origen?: string | null;
  puedeEstarIncompleta?: boolean;
  isActiveFragment: boolean;
  onFragmentClick: (fragment: Fragment) => void;
  type: MessageType;
}

const AssistantMessage = ({
  content,
  fragment,
  origen,
  puedeEstarIncompleta,
  isActiveFragment,
  onFragmentClick,
  type,
}: AssistantMessageProps) => {
  const isError = type === "ERROR";
  const isResult = type === "RESULT";

  return (
    <div className="space-y-3">
      {isError ? (
        <div className="flex gap-2 text-sm leading-relaxed text-destructive">
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p className="whitespace-pre-wrap break-words">
            <span className="sr-only">No se pudo: </span>
            {content}
          </p>
        </div>
      ) : (
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{content}</p>
      )}

      {fragment && isResult && (
        <FragmentCard
          fragment={fragment}
          origen={origen}
          puedeEstarIncompleta={puedeEstarIncompleta}
          isActiveFragment={isActiveFragment}
          onFragmentClick={onFragmentClick}
        />
      )}
    </div>
  );
};

interface MessageCardProps {
  content: string;
  role: MessageRole;
  fragment: Fragment | null;
  /** Titulo de la version de la que salio esta, si no es la anterior del chat (se pidio desde una vieja). */
  origen?: string | null;
  /** De antes de la continuidad de versiones: no hay como saber si esta completa. */
  puedeEstarIncompleta?: boolean;
  isActiveFragment: boolean;
  onFragmentClick: (fragment: Fragment) => void;
  type: MessageType;
}

export const MessageCard = ({
  content,
  role,
  fragment,
  origen = null,
  puedeEstarIncompleta = false,
  isActiveFragment,
  onFragmentClick,
  type,
}: MessageCardProps) => {
  if (role === "ASSISTANT") {
    return (
      <AssistantMessage
        content={content}
        fragment={fragment}
        origen={origen}
        puedeEstarIncompleta={puedeEstarIncompleta}
        isActiveFragment={isActiveFragment}
        onFragmentClick={onFragmentClick}
        type={type}
      />
    );
  }

  return <UserMessage content={content} />;
};

export default MessageCard;
