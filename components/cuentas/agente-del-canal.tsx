"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bot, BotOff } from "lucide-react";

import { setChannelAgentAction } from "@/lib/actions/channels";
import { agenteAtiende, type AgentChannel } from "@/types";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

/**
 * Quien contesta por este canal: el agente o una persona.
 *
 * Por canal y no por negocio. Hay quien quiere al agente en WhatsApp, donde
 * lleva meses funcionando, y una persona en Instagram y Messenger.
 *
 * <b>No desconecta nada.</b> Apagado, los mensajes siguen entrando y viendose
 * en la bandeja: lo unico que cambia es que nadie contesta solo. El
 * interruptor de cada chat sigue mandando dentro de su conversacion.
 */
export function AgenteDelCanal({
  businessId,
  channelId,
  encendido: inicial,
  agentes,
  interruptor = false,
}: {
  /** Como en la app de Mac: un interruptor en vez del boton con nombre. */
  interruptor?: boolean;
  businessId: string;
  channelId: string;
  encendido: boolean;
  /**
   * Los agentes encendidos del negocio. Undefined = quien pinta esto no lo
   * sabe, y entonces el boton no promete nada.
   */
  agentes?: { id: string; name: string; channel: AgentChannel | null }[];
}) {
  const [encendido, setEncendido] = useState(inicial);
  const [pending, startTransition] = useTransition();

  function cambiar() {
    const siguiente = !encendido;
    startTransition(async () => {
      const r = await setChannelAgentAction(businessId, channelId, siguiente);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      setEncendido(siguiente);
      toast.success(
        siguiente
          ? "El agente contesta por este canal."
          : "Aqui contesta una persona. Los mensajes siguen llegando a la bandeja.",
      );
    });
  }

  const Icono = encendido ? Bot : BotOff;

  // Sin agentes encendidos contesta el asistente basico, que no lo configuro
  // nadie. Decir "Agente" ahi es prometer algo que el negocio no ha escrito, y
  // es exactamente la duda que aparecio: "¿quien configuro ese agente?".
  const sinAgente = encendido && agentes !== undefined && agentes.length === 0;

  if (interruptor) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={encendido}
        aria-label="El agente contesta por este número"
        onClick={cambiar}
        disabled={pending}
        className={cn(
          "flex h-6 w-11 items-center rounded-full p-0.5 transition-colors disabled:opacity-60",
          encendido ? "justify-end bg-[#3988e5]" : "justify-start bg-muted-foreground/30",
        )}
      >
        <span className="size-5 rounded-full bg-white shadow" />
      </button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={encendido}
      onClick={cambiar}
      disabled={pending}
      title={
        encendido
          ? "El agente contesta los mensajes de este canal. Pulsa para que conteste una persona."
          : "Aqui contesta una persona. Pulsa para que conteste el agente."
      }
      className={cn(
        "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors disabled:opacity-60",
        encendido
          ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
          : "border-border text-muted-foreground hover:bg-accent",
      )}
    >
      <Icono className="size-3.5" strokeWidth={1.8} aria-hidden />
      {!encendido ? "Persona" : sinAgente ? "Asistente" : "Agente"}
    </button>
  );
}

/**
 * Quien contesta de verdad por este canal, escrito debajo de la fila.
 *
 * El boton dice el modo -maquina o persona-; esto dice CUAL. Un agente es de
 * un canal: si hay uno de Instagram, Instagram lo atiende el -mensajes y
 * comentarios-. Si solo hay agentes "de todos", contesta el general, y se
 * ofrece crear uno propio. Si no hay ninguno, contesta el asistente basico,
 * que nadie configuro, y se dice.
 */
export function QuienContesta({
  provider,
  encendido,
  agentes,
}: {
  provider: string;
  encendido: boolean;
  agentes?: { id: string; name: string; channel: AgentChannel | null }[];
}) {
  if (!encendido || agentes === undefined) return null;

  const nombreDelCanal =
    provider === "INSTAGRAM" ? "Instagram" : provider === "FACEBOOK" ? "Facebook" : "WhatsApp";
  const canalParaCrear = provider === "YCLOUD" ? "META" : provider;
  const crear = (
    <Link
      href={`/agentes/nuevo?canal=${canalParaCrear}`}
      className="underline underline-offset-2"
    >
      Crear un agente de {nombreDelCanal}
    </Link>
  );

  const delCanal = agentes.filter((a) => a.channel && agenteAtiende(a.channel, provider));
  const deTodos = agentes.filter((a) => !a.channel);

  if (delCanal.length > 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Contesta{" "}
        <Link href="/agentes" className="underline underline-offset-2">
          {delCanal.map((a) => a.name).join(", ")}
        </Link>
        , tu agente de {nombreDelCanal}
        {provider === "INSTAGRAM" || provider === "FACEBOOK"
          ? ": los mensajes directos y tambien los comentarios."
          : "."}
      </p>
    );
  }

  if (deTodos.length > 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Contesta{" "}
        <Link href="/agentes" className="underline underline-offset-2">
          {deTodos.map((a) => a.name).join(", ")}
        </Link>
        , que atiende todos los canales. Si por {nombreDelCanal} se habla de otra cosa, {crear}.
      </p>
    );
  }

  return (
    <p className="text-xs text-muted-foreground">
      No tienes un agente para {nombreDelCanal}: contesta el asistente basico, que nadie ha
      configurado. {crear}.
    </p>
  );
}
