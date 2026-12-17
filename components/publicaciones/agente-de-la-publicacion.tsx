"use client";

import { useRef, useState, useTransition } from "react";
import { Bot, BotOff, Hash } from "lucide-react";

import { cambiarAgenteDeLaPublicacionAction } from "@/lib/actions/comentarios";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { PostAgent } from "@/types";

/**
 * El agente en ESTA publicacion: si puede contestar sus comentarios y escribir
 * por privado solo.
 *
 * Lo pidio MVL, que publica en las mismas cuentas lo comercial y lo familiar:
 * en una foto de familia nadie quiere que el agente conteste ni mande un
 * mensaje de ventas. Solo apaga: encendido, siguen mandando los ajustes de la
 * respuesta automatica y el agente del canal, como en cualquier publicacion.
 *
 * El estado se cambia solo con lo que confirma el servidor: si falla, el
 * interruptor se queda como estaba y se dice por que.
 */
export function AgenteDeLaPublicacion({
  businessId,
  postRef,
  agente: inicial,
  puedeEditar,
}: {
  businessId: string;
  postRef: string;
  agente: PostAgent;
  /** PUT_PUBLICACIONES. Sin el, se ve el estado y el interruptor no se puede pulsar. */
  puedeEditar: boolean;
}) {
  const [agente, setAgente] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Un segundo clic antes de que React pinte el pending no manda otra peticion.
  const enVuelo = useRef(false);

  const activo = agente.enabled;
  // Encendido pero bloqueado por otra regla de la publicacion (un hashtag de
  // exclusion, o que falta verificarla): se dice, para no prometer que contesta.
  const bloqueado = agente.reason !== null && agente.reason !== undefined;
  const porHashtag = activo && agente.blockCause === "HASHTAG_EXCLUIDO";
  // Las respuestas automaticas de toda la red estan desactivadas: manda sobre
  // el interruptor de la publicacion, y se dice para no prometer que contesta.
  const porRed = activo && agente.blockCause === "RED_DESACTIVADA";
  const verificando =
    activo &&
    (agente.blockCause === "VERIFICACION_PENDIENTE" || agente.blockCause === "VERIFICACION_FALLIDA");
  const Icono = porHashtag ? Hash : activo && !bloqueado ? Bot : BotOff;
  const red =
    agente.provider === "INSTAGRAM" ? "Instagram" : agente.provider === "FACEBOOK" ? "Facebook" : null;

  function cambiar() {
    if (!puedeEditar || enVuelo.current) return;
    enVuelo.current = true;
    const siguiente = !activo;
    setError(null);
    startTransition(async () => {
      try {
        const r = await cambiarAgenteDeLaPublicacionAction(businessId, postRef, siguiente);
        if (r.error || !r.agente) {
          const motivo = r.error ?? "No se pudo guardar. Intenta de nuevo.";
          setError(motivo);
          toast.error(motivo);
          return;
        }
        setAgente(r.agente);
        toast.success(
          !r.agente.enabled
            ? "Agente desactivado en esta publicacion. Sus comentarios quedan para una persona."
            : r.agente.blockCause === "RED_DESACTIVADA"
              ? "Agente activado en esta publicacion, pero las respuestas automaticas de su red siguen desactivadas."
            : r.agente.blockCause === "HASHTAG_EXCLUIDO"
              ? `Agente activado, pero la publicacion sigue excluida por ${r.agente.excludedHashtag ?? "un hashtag de exclusion"}.`
              : "Agente activado en esta publicacion.",
        );
      } finally {
        enVuelo.current = false;
      }
    });
  }

  return (
    <section
      aria-label="Agente en esta publicacion"
      className="flex w-full flex-col gap-2 rounded-xl border border-border bg-card px-4 py-3"
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            activo && !bloqueado ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
          )}
        >
          <Icono className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Agente en esta publicacion</span>
          <span className="block truncate text-xs text-muted-foreground">
            {!activo
              ? "Agente desactivado"
              : porRed
                ? `Respuestas automaticas desactivadas en ${red ?? "esta red"}`
              : porHashtag
                ? `Agente desactivado por ${agente.excludedHashtag ?? "un hashtag de exclusion"}`
                : agente.blockCause === "VERIFICACION_FALLIDA"
                  ? "Agente habilitado · error de verificacion"
                  : verificando
                    ? "Agente habilitado · verificacion pendiente"
                    : "Agente habilitado"}
            {red ? ` · ${red}` : ""}
          </span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={activo}
          aria-label="Activar agente en esta publicacion"
          aria-busy={pending || undefined}
          onClick={cambiar}
          disabled={!puedeEditar || pending}
          title={
            !puedeEditar
              ? "No tienes permiso para cambiarlo."
              : activo
                ? "Pulsa para que el agente no actue en esta publicacion."
                : "Pulsa para que el agente vuelva a actuar en esta publicacion."
          }
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-60",
            activo ? "bg-primary" : "bg-muted-foreground/30",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "absolute size-5 rounded-full bg-background shadow-sm transition-transform",
              activo ? "translate-x-5" : "translate-x-0.5",
            )}
          />
        </button>
      </div>

      <p className="text-xs text-muted-foreground">
        {!activo
          ? "El agente no respondera comentarios ni enviara mensajes privados automaticamente en esta publicacion."
          : porRed
            ? `Las respuestas automaticas estan desactivadas en todo ${red ?? "esta red"} (se cambian en Publicaciones). El interruptor de esta publicacion sigue activado: al reactivarlas, vuelve a actuar en los comentarios nuevos.`
          : porHashtag
            ? `Esta publicacion contiene ${agente.excludedHashtag ?? "un hashtag"}, configurado como exclusion. El agente no respondera comentarios ni enviara mensajes privados automaticamente. El interruptor sigue activado: si se quita el hashtag del texto o de la lista, vuelve a actuar en los comentarios nuevos.`
            : "El agente puede responder comentarios y enviar mensajes privados automaticamente, siempre que las demas configuraciones lo permitan."}
      </p>

      {activo && bloqueado && !porHashtag && !porRed && <p className="text-xs text-warning">{agente.reason}</p>}

      {pending && <p className="text-xs text-muted-foreground">Guardando...</p>}

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
