"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Bot, ChevronRight, Power } from "lucide-react";

import {
  guardarRespuestaAutomaticaAction,
  type RespuestaAutomaticaState,
} from "@/lib/actions/respuesta-automatica";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast";
import type { AiAgent, InstagramAutoReplySettings } from "@/types";

const inicial: RespuestaAutomaticaState = {};

const CAJA =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary";

/**
 * Como se contestan solos los comentarios: una linea y un modal.
 *
 * <h3>Lo que se pregunta</h3>
 *
 * Con agente: el mensaje de "Algo mas, solo para los comentarios" es el
 * disparador -se publica debajo y abre el DM para que el agente continue-.
 * Sin ese mensaje, solo se contesta si el comentario pide informacion.
 *
 * Sin agente: se pregunta si sale siempre el mismo texto o si lo escribe la
 * IA. El numero de WhatsApp sigue siendo el enlace que se pega al final del
 * privado.
 */
export function ConfigurarRespuesta({
  businessId,
  settings,
  agente,
}: {
  businessId: string;
  settings: InstagramAutoReplySettings;
  agente: AiAgent | null;
}) {
  const [abierto, setAbierto] = useState(false);
  const activa = settings.lista || agente != null;

  const quien = agente
    ? `La escribe ${agente.name}, con sus instrucciones.`
    : settings.escribeConModelo
      ? "La escribe la IA con tu instruccion."
      : "Sale siempre el mismo texto.";

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:border-primary/40"
      >
        <span
          className={
            activa
              ? "flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
              : "flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
          }
        >
          {agente ? <Bot className="size-4" aria-hidden /> : <Power className="size-4" aria-hidden />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">
            Respuesta automatica {activa ? "encendida" : "apagada"}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {activa ? quien : "Los comentarios esperan a una persona."}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
          Configurar
          <ChevronRight className="size-3.5" aria-hidden />
        </span>
      </button>

      {abierto && (
        <ModalRespuesta
          businessId={businessId}
          settings={settings}
          agente={agente}
          onClose={() => setAbierto(false)}
        />
      )}
    </>
  );
}

function ModalRespuesta({
  businessId,
  settings,
  agente,
  onClose,
}: {
  businessId: string;
  settings: InstagramAutoReplySettings;
  agente: AiAgent | null;
  onClose: () => void;
}) {
  const [state, guardar, guardando] = useActionState(
    guardarRespuestaAutomaticaAction.bind(null, businessId),
    inicial,
  );

  const [encendida, setEncendida] = useState(settings.enabled);
  // El agente ya escribe cada respuesta: entonces el modo "plantilla" no
  // aplica y no se ofrece, porque elegirlo no cambiaria nada.
  const [modo, setModo] = useState<"ia" | "plantilla">(
    agente || settings.escribeConModelo ? "ia" : "plantilla",
  );

  // Guardado: se cierra solo. El backend ya contesto los pendientes al guardar.
  const visto = useRef(0);
  useEffect(() => {
    if (!state.savedAt || state.savedAt === visto.current) return;
    visto.current = state.savedAt;
    toast.success(
      encendida
        ? "Guardado. Los pendientes se contestan solos ahora; los nuevos tambien."
        : "Guardado.",
    );
    onClose();
  }, [state.savedAt, encendida, onClose]);

  return (
    <Dialog
      title="Respuesta automatica a comentarios"
      description="Vale para Instagram y para Facebook. Si escribes un mensaje para los comentarios, ese texto dispara la respuesta publica y el DM: el agente sigue la conversacion por interno. Sin ese mensaje, solo contesta cuando el comentario pide informacion."
      onClose={onClose}
      size="lg"
    >
      <form action={guardar} className="space-y-5">
        {state.error && <Alert variant="error">{state.error}</Alert>}

        {/* 1. Encendida o no. */}
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-border p-4">
          <span>
            <span className="block text-sm font-medium">Contestar sola</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Al guardar, contesta tambien los que ya estan pendientes. Cada
              persona recibe como mucho un mensaje directo por publicacion.
            </span>
          </span>
          <input
            type="checkbox"
            name="enabled"
            role="switch"
            aria-checked={encendida}
            checked={encendida}
            onChange={(e) => setEncendida(e.target.checked)}
            className="size-5 shrink-0 accent-primary"
          />
        </label>

        {/* 2. La unica pregunta de verdad. */}
        {agente ? (
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              <Bot className="size-4 text-primary" aria-hidden />
              Lo escribe {agente.name}
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Con el mensaje de abajo: contesta en publico, abre el DM y{" "}
              {agente.name} sigue la conversacion por interno con sus
              instrucciones.{" "}
              <Link href="/agentes" className="underline underline-offset-2">
                Cambiar sus instrucciones
              </Link>
            </p>
            <input type="hidden" name="modo" value="ia" />
          </div>
        ) : (
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">Que contesta</legend>

            <Opcion
              nombre="modo"
              valor="ia"
              elegido={modo === "ia"}
              onElegir={() => setModo("ia")}
              titulo="Que lo escriba la IA"
              detalle="Le dices que hacer, como a alguien del equipo, y ella escribe cada respuesta segun lo que hayan comentado. Nunca inventa precios."
            />
            <Opcion
              nombre="modo"
              valor="plantilla"
              elegido={modo === "plantilla"}
              onElegir={() => setModo("plantilla")}
              titulo="Siempre el mismo texto"
              detalle="A todo el mundo le llega lo mismo. No cuesta nada y sale siempre igual."
            />
          </fieldset>
        )}

        {/* Con agente: el mensaje fijo es el disparador (publico + DM).
            Sin agente y modo IA: el tono es la instruccion al modelo.
            Sin agente y plantilla: el texto publico fijo. */}
        {agente ? (
          <Field
            label="Algo mas, solo para los comentarios"
            htmlFor="publicReply"
            hint={`Este texto se publica debajo del comentario y dispara el flujo: tambien abre el DM para que ${agente.name} continue. Sin el, solo se contesta si el comentario pide informacion.`}
          >
            <textarea
              id="publicReply"
              name="publicReply"
              rows={4}
              maxLength={settings.maxPublica}
              defaultValue={settings.publicReply ?? settings.tone ?? ""}
              placeholder="Hola! Gracias por tu comentario. Te escribi al DM para seguir por ahi."
              className={CAJA}
            />
          </Field>
        ) : modo === "ia" ? (
          <Field
            label="Que tiene que hacer"
            htmlFor="tone"
            hint="Escribelo como una orden. No pidas que te escriban: tu ya les escribes al privado."
          >
            <textarea
              id="tone"
              name="tone"
              rows={4}
              maxLength={settings.maxTono}
              defaultValue={settings.tone ?? ""}
              placeholder="Agradace el interes, invita a seguir por WhatsApp y no des precios ni cifras en el comentario."
              className={CAJA}
            />
          </Field>
        ) : (
          <Field
            label="El texto que se publica debajo del comentario"
            htmlFor="publicReply"
            hint="Lo lee todo el mundo, asi que no pongas el numero ni cifras: el enlace va en el mensaje directo. Con este texto, se contesta aunque el comentario no pida informacion."
          >
            <textarea
              id="publicReply"
              name="publicReply"
              rows={3}
              maxLength={settings.maxPublica}
              defaultValue={settings.publicReply ?? ""}
              placeholder="Gracias por escribir, te acabo de mandar la info por mensaje directo."
              className={CAJA}
            />
          </Field>
        )}

        {/* 4. A donde se manda a la gente: enlace wa.me al final del DM. */}
        <Field
          label="WhatsApp al que se manda a la gente"
          htmlFor="whatsappNumber"
          hint={
            settings.enlaceDeEjemplo
              ? `Celular sin el 57. Al final del mensaje privado se pega un enlace a este numero (ej. ${settings.enlaceDeEjemplo}). Si la publicacion no tiene palabra clave, usa INFO.`
              : "Celular sin el 57. Al final del mensaje privado se pega un enlace wa.me a este numero para que te escriban por WhatsApp."
          }
          error={state.fieldErrors?.whatsappNumber}
        >
          <Input
            id="whatsappNumber"
            name="whatsappNumber"
            inputMode="numeric"
            placeholder="3001234567"
            defaultValue={settings.whatsappNumber ?? ""}
          />
        </Field>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={guardando}>
            {guardando ? "Guardando..." : "Guardar"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Una opcion grande y pulsable entera, no un punto de 16 px. */
function Opcion({
  nombre,
  valor,
  elegido,
  onElegir,
  titulo,
  detalle,
}: {
  nombre: string;
  valor: string;
  elegido: boolean;
  onElegir: () => void;
  titulo: string;
  detalle: string;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
        elegido ? "border-primary/50 bg-primary/5" : "border-border hover:border-primary/30"
      }`}
    >
      <input
        type="radio"
        name={nombre}
        value={valor}
        checked={elegido}
        onChange={onElegir}
        className="mt-0.5 size-4 shrink-0 accent-primary"
      />
      <span>
        <span className="block text-sm font-medium">{titulo}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{detalle}</span>
      </span>
    </label>
  );
}
