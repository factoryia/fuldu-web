"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { createPortal } from "react-dom";
import {
  Archive,
  Eraser,
  RotateCcw,
  Trash2,
  UserCheck,
  UserMinus,
  type LucideIcon,
} from "lucide-react";

import {
  clearConversationAction,
  deleteConversationAction,
  releaseConversationAction,
  takeConversationAction,
  toggleResolvedAction,
} from "@/lib/actions/inbox";
import { etiquetasQueNoSeArchivan } from "@/lib/etiquetas";
import { inboxHref } from "@/lib/inbox-nav";
import type { Conversation } from "@/types";
import { ConfirmarArchivado } from "./confirmar-archivado";

type Resultado = { ok: boolean; message?: string; protegida?: boolean };

/**
 * Una entrada del menu. `alElegir` sustituye a `run` cuando elegirla no es
 * solo llamar al servidor: archivar un chat con etiquetas "No archivar"
 * primero pregunta.
 */
type Opcion = {
  icon: LucideIcon;
  label: string;
  run: () => Promise<Resultado>;
  alElegir?: () => void;
};

/**
 * Menu del clic derecho sobre una fila de la bandeja.
 *
 * Solo trae acciones que ya funcionan. Un menu contextual con la mitad de las
 * entradas apagadas es una lista de promesas, no una herramienta; lo que aun no
 * existe vive en el menu de la conversacion abierta, donde hay sitio para
 * explicarlo.
 *
 * Vaciar y eliminar van separadas por una linea y piden confirmacion aqui
 * mismo. Es el unico sitio de la bandeja donde un clic destruye algo, y el
 * menu se abre con el boton derecho: la posibilidad de darle sin querer es
 * mayor que en cualquier otro sitio. Archivar un chat con etiquetas "No
 * archivar" pregunta de la misma forma, porque archivarlo se las quita.
 *
 * Se pinta en un portal y con posicion fija porque la fila esta dentro de un
 * contenedor con scroll: anclarlo a la fila lo recortaria al llegar al borde.
 */
export function RowContextMenu({
  conversation,
  currentUserId,
  canDelete,
  at,
  onClose,
}: {
  conversation: Conversation;
  currentUserId: string;
  canDelete: boolean;
  at: { x: number; y: number };
  onClose: () => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [confirmando, setConfirmando] = useState<"vaciar" | "eliminar" | "archivar" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) onClose();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };

    // `scroll` con captura: el contenedor de la lista es el que se mueve, y su
    // evento no burbujea hasta document.
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    document.addEventListener("scroll", onClose, true);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("scroll", onClose, true);
    };
  }, [onClose]);

  const mia = conversation.assignedTo === currentUserId;
  const resuelta = conversation.status === "RESOLVED";
  const protegidas = etiquetasQueNoSeArchivan(conversation.tags);

  // `protegida` no es un error: el chat lleva etiquetas "No archivar" que la
  // pantalla no conocia, y hay que preguntar antes de archivarlo.
  const correr = (fn: () => Promise<Resultado>) =>
    startTransition(async () => {
      setError(null);
      const r = await fn();
      if (r.protegida) {
        setConfirmando("archivar");
        return;
      }
      if (!r.ok) {
        setError(r.message ?? "No se pudo completar la accion.");
        return;
      }
      onClose();
    });

  const opciones: Opcion[] = [
    mia
      ? { icon: UserMinus, label: "Devolver al agente", run: () => releaseConversationAction(conversation.id) }
      : {
          icon: UserCheck,
          label: conversation.assignedTo ? "Tomar" : "Atender yo",
          run: () => takeConversationAction(conversation.id),
        },
    // Un hilo que lleva otra persona tambien se puede devolver al agente: si
    // quien lo tomo se fue, la unica alternativa era arrebatarselo con "Tomar"
    // y soltarlo despues, dos pasos para algo que es uno.
    ...(!mia && conversation.assignedTo
      ? [{
          icon: UserMinus,
          label: "Devolver al agente",
          run: () => releaseConversationAction(conversation.id),
        }]
      : []),
    resuelta
      ? { icon: RotateCcw, label: "Reabrir", run: () => toggleResolvedAction(conversation.id, false) }
      : {
          icon: Archive,
          label: "Archivar",
          run: () => toggleResolvedAction(conversation.id, true),
          // Con etiquetas "No archivar" conocidas, se pregunta en el acto.
          alElegir: protegidas.length > 0 ? () => setConfirmando("archivar") : undefined,
        },
  ];

  return createPortal(
    <div
      ref={caja}
      role="menu"
      // Se resta el ancho aproximado si el menu se saldria por la derecha: en
      // la lista, el clic suele caer cerca del borde del panel.
      style={{ top: at.y, left: Math.min(at.x, window.innerWidth - 230) }}
      className="fixed z-50 w-56 overflow-hidden rounded-xl border border-border bg-popover py-1.5 shadow-lg"
    >
      <p className="truncate px-3 pb-1.5 text-[12px] text-subtle">{conversation.displayName}</p>

      {confirmando === "archivar" ? (
        <>
          <ConfirmarArchivado
            etiquetas={protegidas}
            pending={pending}
            onConfirmar={() => correr(() => toggleResolvedAction(conversation.id, true, true))}
            onCancelar={() => setConfirmando(null)}
          />
          {error && <p className="px-3 pb-1 text-[12px] text-destructive">{error}</p>}
        </>
      ) : confirmando ? (
        <div className="px-3 py-1">
          <p className="text-[13px] font-medium text-destructive">
            {confirmando === "eliminar" ? "Eliminar la conversacion" : "Vaciar la conversacion"}
          </p>
          <p className="mt-1 text-[12px] text-muted-foreground">
            {confirmando === "eliminar"
              ? "Se quita de esta bandeja. El correo no se borra del buzon."
              : "Se borran los mensajes; el contacto se queda. El buzon no se toca."}
          </p>
          <div className="mt-2.5 flex items-center gap-2 pb-1">
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                correr(() =>
                  confirmando === "eliminar"
                    ? deleteConversationAction(
                        conversation.id,
                        pathname === `/inbox/${conversation.id}`
                          ? inboxHref(params)
                          : undefined,
                      )
                    : clearConversationAction(conversation.id),
                )
              }
              className="rounded-lg bg-destructive px-2.5 py-1.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {pending ? "Borrando..." : "Si, seguir"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmando(null)}
              className="rounded-lg px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent disabled:opacity-50"
            >
              Cancelar
            </button>
          </div>
          {error && <p className="pb-1 text-[12px] text-destructive">{error}</p>}
        </div>
      ) : (
        <>
        {opciones.map(({ icon: Icon, label, run, alElegir }) => (
          <button
            key={label}
            type="button"
            role="menuitem"
            disabled={pending}
            onClick={() => (alElegir ? alElegir() : correr(run))}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[14px] transition-colors hover:bg-accent disabled:opacity-50"
          >
            <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden />
            {label}
          </button>
        ))}

        {canDelete && (
          <>
            <div className="my-1.5 h-px bg-border" />

            <button
              type="button"
              role="menuitem"
              disabled={pending}
              onClick={() => setConfirmando("vaciar")}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[14px] transition-colors hover:bg-accent disabled:opacity-50"
            >
              <Eraser className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden />
              Vaciar chat
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={pending}
              onClick={() => setConfirmando("eliminar")}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[14px] text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
            >
              <Trash2 className="size-4 shrink-0" strokeWidth={1.7} aria-hidden />
              Eliminar chat
            </button>
        </>
      )}
        </>
      )}
    </div>,
    document.body,
  );
}
