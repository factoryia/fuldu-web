"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  Archive,
  AtSign,
  Bot,
  ChevronDown,
  Pin,
  SquarePen,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";

import type { ChatGuardado } from "@/lib/asistente/historial-local";
import { cn } from "@/lib/utils";
import { IconoDeChat } from "./asistente-icono";

type Vista = "chat" | "complementos";

type Props = {
  chatId: string | null;
  chats: ChatGuardado[];
  vista?: Vista;
  onNuevoChat: () => void;
  onAbrirComplementos: () => void;
  onAbrirChat: (id: string) => void;
  onToggleFijado: (id: string) => void;
  onArchivar: (id: string) => void;
  onEliminar: (id: string) => void;
  onRestaurar?: (id: string) => void;
  onElegirIcono: (id: string) => void;
  onCerrar?: () => void;
  className?: string;
};

const NAV: ReadonlyArray<{
  href?: string;
  label: string;
  icon: LucideIcon;
  accion?: "nuevo" | "complementos";
}> = [
  { label: "Nuevo chat", icon: SquarePen, accion: "nuevo" },
  { label: "Complementos", icon: AtSign, accion: "complementos" },
  { href: "/agentes", label: "Agentes", icon: Bot },
];

const FILA =
  "flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-[15px] font-medium text-foreground transition-colors duration-150 hover:bg-accent";

/**
 * Sidebar del asistente: tokens del design system (sin panel invertido).
 */
export function AsistenteSidebar({
  chatId,
  chats,
  vista = "chat",
  onNuevoChat,
  onAbrirComplementos,
  onAbrirChat,
  onToggleFijado,
  onArchivar,
  onEliminar,
  onRestaurar,
  onElegirIcono,
  onCerrar,
  className,
}: Props) {
  const activos = chats.filter((c) => !c.archivado);
  const fijados = activos.filter((c) => c.fijado);
  const recientes = activos.filter((c) => !c.fijado);
  const archivados = chats.filter((c) => c.archivado);
  const vacio = fijados.length === 0 && recientes.length === 0;

  return (
    <aside
      className={cn(
        "flex h-full w-66 shrink-0 flex-col border-r border-border bg-background",
        className,
      )}
    >
      <div className="flex items-center justify-between px-3 pt-3 lg:hidden">
        <p className="px-2 text-sm font-medium text-foreground">Menu</p>
        {onCerrar && (
          <button
            type="button"
            onClick={onCerrar}
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label="Cerrar menu"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <nav className="space-y-1 px-3 pt-4" aria-label="Asistente">
        {NAV.map((item) => {
          const Icon = item.icon;
          const activo = item.accion === "complementos" && vista === "complementos";
          const clase = cn(FILA, activo && "bg-accent");
          const contenido = (
            <>
              <Icon className="size-[18px] shrink-0 text-foreground" strokeWidth={1.75} aria-hidden />
              <span className="truncate">{item.label}</span>
            </>
          );

          if (item.accion === "nuevo") {
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onNuevoChat();
                  onCerrar?.();
                }}
                className={clase}
              >
                {contenido}
              </button>
            );
          }

          if (item.accion === "complementos") {
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onAbrirComplementos();
                  onCerrar?.();
                }}
                className={clase}
                aria-current={vista === "complementos" ? "page" : undefined}
              >
                {contenido}
              </button>
            );
          }

          return (
            <Link key={item.label} href={item.href!} onClick={() => onCerrar?.()} className={FILA}>
              {contenido}
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {vacio ? (
          <p className="px-3 pt-1 text-sm leading-relaxed text-muted-foreground">
            Tus chats apareceran aqui.
          </p>
        ) : (
          <>
            {fijados.length > 0 && (
              <Seccion titulo="Fijado">
                {fijados.map((c) => (
                  <ChatFila
                    key={c.id}
                    chat={c}
                    activo={vista === "chat" && c.id === chatId}
                    onAbrir={() => {
                      onAbrirChat(c.id);
                      onCerrar?.();
                    }}
                    onToggleFijado={() => onToggleFijado(c.id)}
                    onArchivar={() => onArchivar(c.id)}
                    onEliminar={() => onEliminar(c.id)}
                    onElegirIcono={() => onElegirIcono(c.id)}
                  />
                ))}
              </Seccion>
            )}

            {recientes.length > 0 && (
              <Seccion titulo="Chats">
                {recientes.map((c) => (
                  <ChatFila
                    key={c.id}
                    chat={c}
                    activo={vista === "chat" && c.id === chatId}
                    onAbrir={() => {
                      onAbrirChat(c.id);
                      onCerrar?.();
                    }}
                    onToggleFijado={() => onToggleFijado(c.id)}
                    onArchivar={() => onArchivar(c.id)}
                    onEliminar={() => onEliminar(c.id)}
                    onElegirIcono={() => onElegirIcono(c.id)}
                  />
                ))}
              </Seccion>
            )}
          </>
        )}

        {archivados.length > 0 && (
          <Seccion titulo="Archivados">
            {archivados.map((c) => (
              <ChatFila
                key={c.id}
                chat={c}
                activo={vista === "chat" && c.id === chatId}
                archivado
                onAbrir={() => {
                  onAbrirChat(c.id);
                  onCerrar?.();
                }}
                onRestaurar={() => onRestaurar?.(c.id)}
                onEliminar={() => onEliminar(c.id)}
                onElegirIcono={() => onElegirIcono(c.id)}
              />
            ))}
          </Seccion>
        )}
      </div>
    </aside>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <p className="flex items-center gap-1 px-3 pb-1.5 text-xs font-medium text-muted-foreground">
        {titulo}
        <ChevronDown className="size-3 opacity-70" aria-hidden />
      </p>
      <ul className="space-y-0.5">{children}</ul>
    </div>
  );
}

function ChatFila({
  chat,
  activo,
  archivado = false,
  onAbrir,
  onToggleFijado,
  onArchivar,
  onRestaurar,
  onEliminar,
  onElegirIcono,
}: {
  chat: ChatGuardado;
  activo: boolean;
  archivado?: boolean;
  onAbrir: () => void;
  onToggleFijado?: () => void;
  onArchivar?: () => void;
  onRestaurar?: () => void;
  onEliminar: () => void;
  onElegirIcono: () => void;
}) {
  return (
    <li>
      <div
        className={cn(
          "group flex items-center gap-0.5 rounded-lg transition-colors duration-150",
          activo ? "bg-accent" : "hover:bg-accent/70",
        )}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onElegirIcono();
          }}
          className="ml-1.5 flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
          aria-label="Cambiar icono"
          title="Cambiar icono"
        >
          <IconoDeChat icono={chat.icono} />
        </button>
        <button
          type="button"
          onClick={onAbrir}
          className="flex min-w-0 flex-1 items-center py-2 pr-3 text-left text-sm text-foreground"
        >
          <span className="truncate">{chat.titulo}</span>
        </button>
        <div className="mr-1 hidden shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:flex group-hover:opacity-100">
          {!archivado && onToggleFijado && (
            <Accion
              label={chat.fijado ? "Quitar de fijados" : "Fijar chat"}
              onClick={onToggleFijado}
            >
              <Pin className="size-3.5" strokeWidth={1.75} aria-hidden />
            </Accion>
          )}
          {archivado && onRestaurar ? (
            <Accion label="Restaurar" onClick={onRestaurar}>
              <Archive className="size-3.5" strokeWidth={1.75} aria-hidden />
            </Accion>
          ) : onArchivar ? (
            <Accion label="Archivar" onClick={onArchivar}>
              <Archive className="size-3.5" strokeWidth={1.75} aria-hidden />
            </Accion>
          ) : null}
          <Accion label="Eliminar" onClick={onEliminar} destructive>
            <Trash2 className="size-3.5" strokeWidth={1.75} aria-hidden />
          </Accion>
        </div>
      </div>
    </li>
  );
}

function Accion({
  label,
  onClick,
  children,
  destructive = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  destructive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex size-7 items-center justify-center rounded-md transition-colors hover:bg-background",
        destructive
          ? "text-muted-foreground hover:text-destructive"
          : "text-muted-foreground hover:text-foreground",
      )}
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}
