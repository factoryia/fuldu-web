"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  Archive,
  Eraser,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Trash2,
  UserCheck,
  UserMinus,
  Quote,
  type LucideIcon,
} from "lucide-react";

import { useSearchParams } from "next/navigation";

import {
  clearConversationAction,
  deleteConversationAction,
  releaseConversationAction,
  setPriorityAction,
  takeConversationAction,
  toggleResolvedAction,
} from "@/lib/actions/inbox";
import { aprenderDeLaConversacion } from "@/lib/actions/estilo";
import { etiquetasQueNoSeArchivan } from "@/lib/etiquetas";
import { toast } from "@/lib/toast";
import { inboxHref } from "@/lib/inbox-nav";
import { cn } from "@/lib/utils";
import type { Conversation } from "@/types";
import { ConfirmarArchivado } from "./confirmar-archivado";
import { NIVELES_PRIORIDAD } from "./priority-chip";
import { RenameContactDialog } from "./rename-contact";

type Resultado = { ok: boolean; message?: string; protegida?: boolean };

/**
 * Una accion del menu.
 *
 * @param alElegir sustituye a `run` cuando elegirla no es solo llamar al
 *   servidor: archivar un chat con etiquetas "No archivar" primero pregunta.
 */
type Entrada = {
  icon: LucideIcon;
  label: string;
  hint?: string;
  run: () => Promise<Resultado>;
  alElegir?: () => void;
};

/**
 * Menu de acciones del hilo.
 *
 * Solo lo que funciona. Escalar a un bot concreto no esta: hace falta un
 * agente, y un boton apagado con "Pronto" no ayuda a atender.
 *
 * Estado de cada una:
 *  - Asignar, soltar, archivar y reabrir → endpoints reales.
 *  - Prioridad → alta, media o baja. Volver a pulsar la misma la quita.
 *  - Vaciar y eliminar → ya existen, y son las unicas acciones de la bandeja
 *    que destruyen algo. Piden confirmacion dentro del propio menu y solo las
 *    ve el dueno: el historial de una conversacion es la prueba de lo que se
 *    le dijo a un cliente.
 *  - Archivar un chat con etiquetas "No archivar" tambien pregunta, aqui
 *    mismo y para cualquiera que pueda archivar: archivarlo le quita esas
 *    etiquetas.
 */
export function ConversationMenu({
  conversation,
  currentUserId,
  canDelete,
  canManage = true,
  canLearn = true,
  businessId,
}: {
  conversation: Conversation;
  currentUserId: string;
  /** DELETE_CHATS: vaciar y eliminar. */
  canDelete: boolean;
  /** PUT_CHATS: tomar, soltar, archivar, reabrir, renombrar y priorizar (permisos v2). */
  canManage?: boolean;
  /** POST_ESTILO: aprender como le hablas a esta persona. */
  canLearn?: boolean;
  /** Null si quien mira no pertenece a ningun negocio: entonces no se aprende de nada. */
  businessId?: string | null;
}) {
  const params = useSearchParams();
  const [abierto, setAbierto] = useState(false);
  const [renombrando, setRenombrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const caja = useRef<HTMLDivElement>(null);

  // Que confirmacion esta pedida, si alguna. El menu cambia de cara en vez de
  // abrir un dialogo del navegador: un confirm() se acepta sin leerlo.
  const [confirmando, setConfirmando] = useState<"vaciar" | "eliminar" | "archivar" | null>(null);

  // Cerrar al pulsar fuera o con Escape. Sin esto, el menu se queda abierto
  // mientras se navega y tapa la conversacion siguiente.
  useEffect(() => {
    if (!abierto) return;

    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) cerrar();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      cerrar();
    };

    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  const mia = conversation.assignedTo === currentUserId;
  const resuelta = conversation.status === "RESOLVED";
  const protegidas = etiquetasQueNoSeArchivan(conversation.tags);

  // `protegida` es la unica respuesta que no es ni exito ni error: el chat
  // lleva etiquetas "No archivar" que la pantalla no conocia, y hay que
  // preguntar antes de archivarlo.
  const correr = (fn: () => Promise<Resultado>) => {
    startTransition(async () => {
      setError(null);
      const r = await fn();
      if (r.ok) cerrar();
      else if (r.protegida) setConfirmando("archivar");
      else setError(r.message ?? "No se pudo completar la accion.");
    });
  };

  /**
   * Aprender de este chat.
   *
   * Lee el hilo entero y escribe como le hablas a esta persona; lo deja
   * aprendiendo, asi que cada noche se revisa si hubo respuestas nuevas. No
   * guarda mensajes: guarda la descripcion, y se ensena aqui mismo para que
   * se vea que aprendio algo y no un "guardado" que no cambia nada.
   */
  const aprenderDeEsteChat = async () => {
    if (!businessId) return { ok: false, message: "Tu usuario no pertenece a ningun negocio." };

    const r = await aprenderDeLaConversacion(businessId, conversation.id);
    if (r.error || !r.perfil) return { ok: false, message: r.error ?? "No se pudo aprender." };

    toast.success(
      `Aprendido como le hablas a ${r.perfil.contactName}: "${r.perfil.profile.slice(0, 140)}${r.perfil.profile.length > 140 ? "..." : ""}" `
        + "Sigue aprendiendo cada noche. Lo ves y lo corriges en Conocimiento -> Como hablas.",
    );
    return { ok: true };
  };

  const todas: Entrada[] = [
    ...(businessId
      ? [
          {
            icon: Quote,
            label: "Aprender de este chat",
            hint: "Lee el chat y aprende como le hablas a esta persona",
            run: aprenderDeEsteChat,
          },
        ]
      : []),
    mia
      ? {
          icon: UserMinus,
          label: "Dejar al bot",
          hint: "La respuesta automatica vuelve a atender",
          run: () => releaseConversationAction(conversation.id),
        }
      : {
          icon: UserCheck,
          label: conversation.assignedTo ? "Tomar" : "Atender yo",
          hint: undefined as string | undefined,
          run: () => takeConversationAction(conversation.id),
        },
    resuelta
      ? {
          icon: RotateCcw,
          label: "Reabrir",
          hint: undefined as string | undefined,
          run: () => toggleResolvedAction(conversation.id, false),
        }
      : {
          icon: Archive,
          label: "Archivar",
          hint: "Sale de la bandeja activa",
          run: () => toggleResolvedAction(conversation.id, true),
          // Si ya se sabe que lleva etiquetas "No archivar", la pregunta se
          // abre en el acto: no hay nada que esperar del servidor.
          alElegir: protegidas.length > 0 ? () => setConfirmando("archivar") : undefined,
        },
  ];

  // Cada entrada con su permiso: aprender es de Como hablamos; lo demas,
  // ordenar la bandeja.
  const disponibles = todas.filter((e) =>
    e.label === "Aprender de este chat" ? canLearn : canManage,
  );
  const puedeBorrar = canDelete;
  const prioridad = conversation.priority ?? null;

  function cerrar() {
    setAbierto(false);
    setConfirmando(null);
    setError(null);
  }

  function confirmar() {
    if (confirmando === "vaciar") {
      correr(() => clearConversationAction(conversation.id));
      return;
    }
    // Al eliminar hay que salir del hilo: la pagina que se esta mirando deja
    // de existir. El redirect va en la accion, no aqui: si solo se hace
    // router.push despues, Next revalida esta misma URL, pinta el 404 y el
    // push ya no llega.
    startTransition(async () => {
      const r = await deleteConversationAction(conversation.id, inboxHref(params));
      if (!r.ok) {
        setError(r.message);
        return;
      }
      cerrar();
    });
  }

  const item =
    "flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[13px] transition-colors hover:bg-accent disabled:opacity-50";

  return (
    <div ref={caja} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-label="Mas acciones"
        className={cn(
          "flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
          abierto && "bg-accent text-foreground",
        )}
      >
        <MoreHorizontal className="size-[18px]" strokeWidth={1.7} aria-hidden />
      </button>

      {abierto && (
        <div
          role="menu"
          className="absolute right-0 top-10 z-40 w-52 overflow-hidden rounded-xl border border-border bg-popover py-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            title="Como aparece en la bandeja"
            disabled={!canManage}
            onClick={() => {
              setAbierto(false);
              setRenombrando(true);
            }}
            className={item}
          >
            <Pencil className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden />
            {conversation.contactName ? "Cambiar nombre" : "Poner nombre"}
          </button>

          <div className="my-0.5 h-px bg-border" />

          {confirmando === "archivar" ? (
            <ConfirmarArchivado
              compacto
              etiquetas={protegidas}
              pending={pending}
              onConfirmar={() => correr(() => toggleResolvedAction(conversation.id, true, true))}
              onCancelar={() => setConfirmando(null)}
            />
          ) : (
            disponibles.map(({ icon: Icon, label, hint, run, alElegir }) => (
              <button
                key={label}
                type="button"
                role="menuitem"
                title={hint}
                disabled={pending}
                onClick={() => (alElegir ? alElegir() : correr(run))}
                className={item}
              >
                <Icon className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden />
                {label}
              </button>
            ))
          )}

          <div className="my-0.5 h-px bg-border" />
          <div className="px-2.5 py-1.5">
            <p className="mb-1 text-[11px] text-muted-foreground">Prioridad</p>
            <div className="flex gap-1">
              {NIVELES_PRIORIDAD.map(({ valor, label }) => {
                const activa = prioridad === valor;
                return (
                  <button
                    key={valor}
                    type="button"
                    disabled={pending || !canManage}
                    title={activa ? "Quitar prioridad" : `Prioridad ${label.toLowerCase()}`}
                    onClick={() =>
                      correr(() =>
                        setPriorityAction(conversation.id, activa ? null : valor),
                      )
                    }
                    className={cn(
                      "flex-1 rounded-md px-1.5 py-1 text-[12px] font-medium transition-colors disabled:opacity-50",
                      activa
                        ? valor === "ALTA"
                          ? "bg-destructive/12 text-destructive"
                          : valor === "MEDIA"
                            ? "bg-[var(--warning)]/12 text-[var(--warning)]"
                            : "bg-secondary text-foreground"
                        : "text-muted-foreground hover:bg-accent",
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {puedeBorrar && (
            <>
              <div className="my-0.5 h-px bg-border" />

              {confirmando === "vaciar" || confirmando === "eliminar" ? (
                <div className="px-2.5 py-1.5">
                  <p className="text-[13px] font-medium text-destructive">
                    {confirmando === "eliminar"
                      ? "Eliminar esta conversacion"
                      : "Vaciar esta conversacion"}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                    {confirmando === "eliminar"
                      ? "Se quita de esta bandeja. El correo no se borra."
                      : "Se van los mensajes. El contacto se queda."}
                  </p>

                  <div className="mt-2 flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={confirmar}
                      className="rounded-md bg-destructive px-2 py-1 text-[12px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {pending
                        ? "Borrando..."
                        : confirmando === "eliminar"
                          ? "Si, eliminar"
                          : "Si, vaciar"}
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => setConfirmando(null)}
                      className="rounded-md px-2 py-1 text-[12px] text-muted-foreground transition-colors hover:bg-accent disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    title="Borra los mensajes, deja el contacto"
                    disabled={pending}
                    onClick={() => setConfirmando("vaciar")}
                    className={item}
                  >
                    <Eraser className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden />
                    Vaciar
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    title="El buzon no se toca"
                    disabled={pending}
                    onClick={() => setConfirmando("eliminar")}
                    className={cn(item, "text-destructive hover:bg-destructive/10")}
                  >
                    <Trash2 className="size-3.5 shrink-0" strokeWidth={1.7} aria-hidden />
                    Eliminar
                  </button>
                </>
              )}
            </>
          )}

          {error && <p className="px-2.5 pb-1 pt-1 text-[12px] text-destructive">{error}</p>}
        </div>
      )}

      {renombrando && (
        <RenameContactDialog
          conversationId={conversation.id}
          inicial={conversation.contactName ?? ""}
          placeholder={conversation.contactRef}
          onClose={() => setRenombrando(false)}
        />
      )}
    </div>
  );
}
