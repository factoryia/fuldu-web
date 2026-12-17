"use client";

import { useActionState, useEffect, useRef } from "react";
import { Bot } from "lucide-react";

import {
  responderPendientesAction,
  type PendientesState,
} from "@/lib/actions/comentarios";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";

const inicial: PendientesState = {};

/**
 * Contesta de una los comentarios viejos que quedaron sin responder.
 *
 * Es el mismo camino que sigue un comentario recien llegado -la misma
 * clasificacion, el mismo candado, la misma ventana de siete dias-, asi que
 * pulsarlo dos veces no escribe dos veces.
 *
 * Con {@code postRef} solo mira esa publicacion; sin el, todas las del
 * negocio (el boton de la lista).
 */
export function ResponderPendientes({
  businessId,
  postRef,
}: {
  businessId: string;
  /** Solo esta publicacion. Sin el, todas. */
  postRef?: string;
}) {
  const [state, responder, trabajando] = useActionState(
    responderPendientesAction.bind(null, businessId, postRef ?? null),
    inicial,
  );

  const r = state.resultado;
  const visto = useRef("");
  const deEsta = Boolean(postRef);

  useEffect(() => {
    const clave = state.error
      ? `e:${state.error}`
      : r
        ? `r:${r.apagada}:${r.mirados}:${r.contestados}:${r.omitidos}:${r.fallidos}:${r.inciertos ?? 0}`
        : "";
    if (!clave || clave === visto.current) return;
    visto.current = clave;

    if (state.error) {
      toast.error(state.error);
      return;
    }
    if (!r) return;

    if (r.apagada) {
      toast.info(
        "La respuesta automatica esta apagada. Abre una publicacion y enciendela en Respuesta automatica.",
      );
      return;
    }
    if (r.mirados === 0) {
      toast.success(
        deEsta
          ? "En esta publicacion no quedaba ninguno sin responder."
          : "No quedaba ningun comentario sin responder.",
      );
      return;
    }

    /*
      Lo normal es que la mayoria no se contesten: emojis, felicitaciones,
      quejas y comentarios que no piden nada. Sin decirlo, el boton parece
      roto -"le di y no paso nada"-, asi que cuando no contesto ninguno se
      explica por que en vez de dar un numero en seco.
    */
    /*
      Los sin confirmar van aparte y con su propio aviso: no es que Meta los
      rechazara, es que no se sabe si salieron. Mezzi no los reintenta -seria
      escribirle dos veces- y hay que mirarlos en Instagram.
    */
    const inciertos = r.inciertos ?? 0;
    const sinConfirmar =
      inciertos > 0
        ? `${inciertos} sin confirmar: miralos en Instagram (filtro Por revisar)`
        : null;

    if (r.contestados === 0) {
      const texto =
        `Revise ${r.mirados} y ninguno pedia informacion de forma clara` +
        (r.fallidos > 0 ? `; ${r.fallidos} los rechazo Meta` : "") +
        (sinConfirmar ? `; ${sinConfirmar}` : "") +
        ". Los que quedan son para que los lea una persona.";
      toast.info(texto);
      return;
    }

    const partes = [`${r.contestados} contestados`];
    if (r.omitidos > 0) partes.push(`${r.omitidos} para una persona`);
    if (r.fallidos > 0) partes.push(`${r.fallidos} que Meta rechazo`);
    if (sinConfirmar) partes.push(sinConfirmar);
    const alcance = deEsta ? "En esta publicacion · " : "";
    const texto = `${alcance}${r.mirados} revisados · ${partes.join(" · ")}`;
    if (sinConfirmar || r.fallidos > 0) toast.info(texto);
    else toast.success(texto);
  }, [state.error, r, deEsta]);

  return (
    <form action={responder}>
      <Button type="submit" variant="secondary" size="sm" disabled={trabajando}>
        <Bot className="size-4" aria-hidden />
        {trabajando
          ? "Contestando..."
          : deEsta
            ? "Responder pendientes de esta"
            : "Responder pendientes"}
      </Button>
    </form>
  );
}
