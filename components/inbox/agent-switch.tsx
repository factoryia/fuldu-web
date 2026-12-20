"use client";

import { clockTime, diaYHora } from "@/lib/format";
import { useState, useTransition } from "react";
import { Bot, BotOff } from "lucide-react";

import { setAgentEnabledAction } from "@/lib/actions/inbox";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { AgentState } from "@/types";

/**
 * El agente, encendido o apagado en ESTE chat.
 *
 * Lo pidio MvL: un boton por conversacion, no un ajuste general. Dice el
 * estado real, no solo el interruptor: el agente tambien se calla cuando lo
 * atiende una persona o cuando contestaron desde el celular, y un boton que
 * dijera "encendido" en esos casos seria mentir. Encender quita todo lo que
 * lo calla, y el agente retoma leyendo lo que ya se hablo.
 *
 * Lo unico que no se quita desde aqui es el canal en "Persona": es un ajuste
 * del negocio, de Ajustes > Cuentas, y ningun chat de ese canal recibe
 * respuesta del agente. Entonces el boton lo dice y no se deja pulsar.
 */
export function AgentSwitch({
  conversationId,
  estado: inicial,
}: {
  conversationId: string;
  estado: AgentState;
}) {
  const [estado, setEstado] = useState(inicial);
  const [pending, startTransition] = useTransition();

  function cambiar() {
    const encender = !estado.on;
    startTransition(async () => {
      const r = await setAgentEnabledAction(conversationId, encender);
      if (!r.ok) {
        toast(r.message, "error");
        return;
      }
      setEstado(r.estado);
      toast(
        encender
          ? "Agente encendido en este chat. Retoma con lo que ya se hablo."
          : r.estado.reason === "OFF" && r.estado.until
            ? `Agente apagado en este chat. Vuelve solo ${diaYHora(r.estado.until)}.`
            : "Agente apagado en este chat.",
      );
    });
  }

  const Icono = estado.on ? Bot : BotOff;
  const delCanal = estado.reason === "CHANNEL";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={estado.on}
      onClick={cambiar}
      disabled={pending || delCanal}
      title={explicacion(estado)}
      className={cn(
        "flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[13px] font-medium transition-colors disabled:opacity-60",
        estado.on
          ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
          : "border-border text-muted-foreground hover:bg-accent",
      )}
    >
      <Icono className="size-4" strokeWidth={1.8} aria-hidden />
      <span className="hidden 2xl:inline">{estado.on ? "Agente encendido" : etiqueta(estado)}</span>
      <span
        aria-hidden
        className={cn(
          "relative ml-0.5 inline-flex h-4 w-7 shrink-0 rounded-full transition-colors",
          estado.on ? "bg-primary" : "bg-muted-foreground/30",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-3 rounded-full bg-background transition-transform",
            estado.on ? "translate-x-3.5" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}

function etiqueta(estado: AgentState): string {
  if (estado.reason === "PERSON") return "Agente en pausa";
  if (estado.reason === "PHONE") return "Agente en pausa";
  return "Agente apagado";
}

function explicacion(estado: AgentState): string {
  if (estado.on) return "El agente contesta en este chat. Pulsa para apagarlo solo aqui.";
  if (estado.reason === "CHANNEL") {
    return "En este canal contesta una persona: el agente no contesta ningun chat suyo. Se enciende en Ajustes > Cuentas.";
  }
  if (estado.reason === "PERSON") return "Lo atiende una persona. Pulsa para devolverselo al agente.";
  if (estado.reason === "PHONE") {
    const hora = estado.until
      ? clockTime(estado.until)
      : null;
    return `Contestaron desde el celular: el agente espera${hora ? ` hasta las ${hora}` : ""}. Pulsa para encenderlo ya.`;
  }
  // Con la retoma del agente encendida en el negocio, el apagado vence solo.
  if (estado.until) {
    return `Apagado en este chat. Vuelve solo ${diaYHora(estado.until)}. Pulsa para encenderlo ya.`;
  }
  return "Apagado en este chat hasta que lo enciendas. Pulsa para encenderlo.";
}
