"use client";

import { useRef, useState, useTransition } from "react";

import {
  cambiarDmDesdeComentariosAction,
  cambiarRespuestasDeLaRedAction,
  type RespuestasDeLaRedState,
} from "@/lib/actions/comentarios";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { LogoCanal } from "@/components/publicaciones/logo-canal";
import { RelativeTime } from "@/components/relative-time";
import type { RespuestasDeLaRed } from "@/types";

type Red = RespuestasDeLaRed["provider"];

const NOMBRE: Record<Red, string> = { INSTAGRAM: "Instagram", FACEBOOK: "Facebook" };

/**
 * Las respuestas automaticas a los comentarios, red por red.
 *
 * Desactivar una red no toca la otra, ni WhatsApp, ni lo que se contesta a
 * mano: los comentarios se siguen registrando y se pueden contestar desde
 * aqui, pero nada automatico los contesta ni escribe el mensaje privado que
 * sale de ellos. Al reactivarla solo se contestan los comentarios nuevos.
 *
 * Debajo de cada red, el mensaje privado desde comentarios (V287): si ademas
 * de contestar en publico se le escribe por privado a quien comento. Esta
 * subordinado a la red -con la red apagada no sale nada, aunque se conserve
 * la preferencia- y es independiente del agente de mensajes privados.
 *
 * Cada interruptor cambia solo con lo que confirma el servidor: si falla, se
 * queda como estaba y se dice por que.
 */
export function RespuestasPorRed({
  businessId,
  redes,
  puedeEditar,
}: {
  businessId: string;
  /** Solo las redes que el negocio tiene conectadas. */
  redes: RespuestasDeLaRed[];
  /** PUT_RESPUESTA_AUTOMATICA. Sin el, se ve el estado y no se puede cambiar. */
  puedeEditar: boolean;
}) {
  if (redes.length === 0) return null;
  return (
    <section
      aria-label="Respuestas automaticas a comentarios"
      className="flex w-full flex-col gap-3 rounded-xl border border-border bg-card px-4 py-3"
    >
      <div>
        <h2 className="text-sm font-medium">Respuestas automaticas a comentarios</h2>
        <p className="text-xs text-muted-foreground">
          Desactivalas en una red para que sus comentarios queden solo para una persona. Las respuestas
          manuales siguen funcionando.
        </p>
      </div>
      <ul className="flex flex-col divide-y divide-border">
        {redes.map((r) => (
          <li key={r.provider} className="py-2 first:pt-0 last:pb-0">
            <InterruptoresDeRed businessId={businessId} inicial={r} puedeEditar={puedeEditar} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Un cambio contra el servidor: un clic a la vez, y el estado solo cambia con
 * lo que el servidor confirma.
 */
function useCambio(alGuardar: (r: RespuestasDeLaRed) => void) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Un segundo clic antes de que React pinte el pending no manda otra peticion.
  const enVuelo = useRef(false);

  function lanzar(peticion: () => Promise<RespuestasDeLaRedState>, exito: (r: RespuestasDeLaRed) => string) {
    if (enVuelo.current) return;
    enVuelo.current = true;
    setError(null);
    startTransition(async () => {
      try {
        const r = await peticion();
        if (r.error || !r.red) {
          const motivo = r.error ?? "No se pudo guardar. Intenta de nuevo.";
          setError(motivo);
          toast.error(motivo);
          return;
        }
        alGuardar(r.red);
        toast.success(exito(r.red));
      } finally {
        enVuelo.current = false;
      }
    });
  }

  return { error, pending, lanzar };
}

function InterruptoresDeRed({
  businessId,
  inicial,
  puedeEditar,
}: {
  businessId: string;
  inicial: RespuestasDeLaRed;
  puedeEditar: boolean;
}) {
  const [red, setRed] = useState(inicial);
  const deLaRed = useCambio(setRed);
  const delDm = useCambio(setRed);

  const nombre = NOMBRE[red.provider] ?? red.provider;
  const activas = red.enabled;
  const pending = deLaRed.pending || delDm.pending;

  function cambiarRed() {
    if (!puedeEditar || pending) return;
    deLaRed.lanzar(
      () => cambiarRespuestasDeLaRedAction(businessId, red.provider, !activas),
      mensajeDeExito,
    );
  }

  function cambiarDm() {
    if (!puedeEditar || pending) return;
    delDm.lanzar(
      () => cambiarDmDesdeComentariosAction(businessId, red.provider, !red.dmEnabled),
      mensajeDelDm,
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-3">
        <LogoCanal provider={red.provider} size={24} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{nombre}</span>
          <span
            className={cn(
              "block truncate text-xs",
              activas ? "text-muted-foreground" : "text-warning",
            )}
          >
            {activas ? "Activadas" : "Desactivadas"}
            {!activas && red.changedAt ? (
              <>
                {" · "}
                <RelativeTime iso={red.changedAt} />
              </>
            ) : null}
          </span>
        </span>
        <Interruptor
          encendido={activas}
          etiqueta={`Respuestas automaticas en ${nombre}`}
          pending={deLaRed.pending}
          deshabilitado={!puedeEditar || pending}
          titulo={
            !puedeEditar
              ? "No tienes permiso para cambiarlo."
              : activas
                ? `Pulsa para que nada automatico conteste los comentarios de ${nombre}.`
                : `Pulsa para volver a contestar solos los comentarios nuevos de ${nombre}.`
          }
          onClick={cambiarRed}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        {!activas
          ? `Los comentarios nuevos de ${nombre} se registran, pero no se responden ni se envian mensajes privados automaticamente. Al reactivarlas no se contestan los que llegaron mientras tanto.`
          : red.respondeSola
            ? `Se responden solos los comentarios nuevos de ${nombre}, segun la respuesta automatica, el agente de ${nombre} y cada publicacion.`
            : `No hay respuesta automatica ni agente de ${nombre} que conteste solo: sus comentarios quedan para una persona.`}
      </p>

      <div className="mt-1 flex items-start gap-3 rounded-lg bg-muted/40 px-3 py-2">
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium">Mensaje privado al comentar</span>
          <span className="block text-xs text-muted-foreground">
            Permite enviar automaticamente un mensaje privado a los usuarios que comenten tus publicaciones. Es
            independiente del agente de mensajes privados.
          </span>
          <span
            className={cn(
              "mt-0.5 block text-xs",
              red.enviaDm ? "text-muted-foreground" : !activas && red.dmEnabled ? "text-warning" : "text-muted-foreground",
            )}
          >
            {estadoDelDm(red, nombre)}
          </span>
        </span>
        <Interruptor
          encendido={red.dmEnabled}
          etiqueta={`Mensaje privado desde comentarios en ${nombre}`}
          pending={delDm.pending}
          deshabilitado={!puedeEditar || pending}
          titulo={
            !puedeEditar
              ? "No tienes permiso para cambiarlo."
              : red.dmEnabled
                ? `Pulsa para contestar los comentarios de ${nombre} solo en publico.`
                : `Pulsa para escribir tambien por privado a quien comente en ${nombre}.`
          }
          onClick={cambiarDm}
        />
      </div>

      {pending && <p className="text-xs text-muted-foreground">Guardando...</p>}

      {(deLaRed.error || delDm.error) && (
        <p role="alert" className="text-xs text-destructive">
          {deLaRed.error ?? delDm.error}
        </p>
      )}
    </div>
  );
}

function Interruptor({
  encendido,
  etiqueta,
  pending,
  deshabilitado,
  titulo,
  onClick,
}: {
  encendido: boolean;
  etiqueta: string;
  pending: boolean;
  deshabilitado: boolean;
  titulo: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={encendido}
      aria-label={etiqueta}
      aria-busy={pending || undefined}
      onClick={onClick}
      disabled={deshabilitado}
      title={titulo}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:cursor-not-allowed disabled:opacity-60",
        encendido ? "bg-primary" : "bg-muted-foreground/30",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute size-5 rounded-full bg-background shadow-sm transition-transform",
          encendido ? "translate-x-5" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

/** Lo que pasa hoy con el DM al comentar, combinando los dos interruptores. */
function estadoDelDm(r: RespuestasDeLaRed, nombre: string) {
  if (!r.dmEnabled) return "Desactivado: los comentarios se contestan solo en publico.";
  if (!r.enabled) {
    return `Activado, pero con las respuestas automaticas de ${nombre} desactivadas tampoco se envia.`;
  }
  if (!r.enviaDm) return "Activado, pero hoy no hay nada que conteste solo en esta red.";
  return "Activado: un mensaje por persona y publicacion, ademas de la respuesta publica.";
}

function mensajeDeExito(r: RespuestasDeLaRed) {
  const nombre = NOMBRE[r.provider] ?? r.provider;
  if (!r.enabled) {
    const cerrados =
      r.cerrados > 0
        ? ` ${r.cerrados} ${r.cerrados === 1 ? "comentario pendiente no se contestara solo" : "comentarios pendientes no se contestaran solos"}.`
        : "";
    return `Respuestas automaticas desactivadas en ${nombre}.${cerrados}`;
  }
  return r.respondeSola
    ? `Respuestas automaticas activadas en ${nombre}. Se contestan los comentarios nuevos.`
    : `Activadas en ${nombre}, pero no hay respuesta automatica ni agente de ${nombre} que conteste solo.`;
}

function mensajeDelDm(r: RespuestasDeLaRed) {
  const nombre = NOMBRE[r.provider] ?? r.provider;
  if (!r.dmEnabled) return `Mensaje privado desde comentarios desactivado en ${nombre}. Se contesta solo en publico.`;
  return r.enabled
    ? `Mensaje privado desde comentarios activado en ${nombre}.`
    : `Mensaje privado activado en ${nombre}, pero no se enviara mientras sus respuestas automaticas esten desactivadas.`;
}
