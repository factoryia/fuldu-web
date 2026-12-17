"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { Check } from "lucide-react";

import {
  saveAgentResumeAction,
  type AgentResumeState,
} from "@/lib/actions/agent-resume";
import { campoEncendida, campoHoras } from "@/lib/agent-resume-campos";
import { CHANNEL_LOGO } from "@/lib/cuentas";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AgentResumeChannel, AgentResumeSettings } from "@/types";

const initial: AgentResumeState = {};

/**
 * Solo el dibujo: que logo lleva cada canal. Que canales hay y como se llaman
 * lo dice el backend; un canal que no este aqui sale sin logo, no desaparece.
 */
const LOGO: Record<string, string> = {
  WHATSAPP: CHANNEL_LOGO.whatsapp,
  INSTAGRAM: CHANNEL_LOGO.instagram,
  FACEBOOK: CHANNEL_LOGO.facebook,
  EMAIL: CHANNEL_LOGO.gmail,
};

/**
 * La retoma del agente: que el apagado manual de un chat venza solo, canal por
 * canal.
 *
 * Una fila por cada canal que el negocio tiene conectado. WhatsApp es una sola
 * fila aunque el negocio tenga dos numeros, o YCloud y Meta: el backend ya los
 * agrupa. Un solo boton guarda toda la tarjeta.
 *
 * Formulario aparte, con su propio boton, como el de las conversaciones
 * abandonadas: es otra decision, y compartir el guardar haria que encender una
 * pareciera encender la otra.
 *
 * El campo de horas no se deshabilita con la casilla. Un campo deshabilitado
 * no viaja con el formulario, y entonces guardar con la casilla desmarcada
 * fallaba la validacion de un valor que nadie habia tocado.
 */
export function AgentResumeForm({
  businessId,
  settings,
}: {
  businessId: string;
  settings: AgentResumeSettings;
}) {
  // Sin `channels` es un backend de antes, en el rato del despliegue en que
  // la pantalla nueva llega primero: no se rompe, no ensena filas.
  const conectados = (settings.channels ?? []).filter((c) => c.connected);
  const [state, formAction, pending] = useActionState(
    saveAgentResumeAction.bind(
      null,
      businessId,
      settings.minHours,
      settings.maxHours,
      conectados.map((c) => c.channel),
    ),
    initial,
  );

  const [encendidos, setEncendidos] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(conectados.map((c) => [c.channel, c.enabled])),
  );

  return (
    <form action={formAction} className="space-y-6 mt-8">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.savedAt && !state.error && (
        <Alert variant="success">Guardado. El cambio aplica en la siguiente vuelta.</Alert>
      )}

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Retoma del agente</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Para los chats en los que alguien apago el agente y olvido volver a encenderlo. Cada
            canal tiene la suya.
          </p>
        </header>

        {conectados.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground sm:p-6">
            Cuando conectes un canal podras decidir aqui si el agente vuelve solo a sus chats.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {conectados.map((canal) => (
              <FilaDeCanal
                key={canal.channel}
                canal={canal}
                encendida={encendidos[canal.channel] ?? false}
                onCambiar={(v) => setEncendidos((antes) => ({ ...antes, [canal.channel]: v }))}
                settings={settings}
                error={state.fieldErrors?.[campoHoras(canal.channel)]}
              />
            ))}
          </ul>
        )}

        <div className="border-t border-border p-4 sm:p-6">
          <Alert variant="info">
            No le escribe a nadie: el agente contesta cuando el cliente vuelva a escribir, y
            no responde lo que llego mientras estaba apagado. Si el chat lo lleva una
            persona, <strong>sigue con esa persona</strong>. Los chats que ya estaban apagados
            empiezan a contar desde que activas esta opcion en su canal.
          </Alert>
        </div>
      </section>

      {conectados.length > 0 && (
        <div className="flex items-center gap-3">
          <Button type="submit" loading={pending}>
            {!pending && <Check aria-hidden />}
            Guardar cambios
          </Button>
        </div>
      )}
    </form>
  );
}

function FilaDeCanal({
  canal,
  encendida,
  onCambiar,
  settings,
  error,
}: {
  canal: AgentResumeChannel;
  encendida: boolean;
  onCambiar: (encendida: boolean) => void;
  settings: AgentResumeSettings;
  error?: string;
}) {
  const logo = LOGO[canal.channel];
  const idHoras = `agentResumeHours-${canal.channel}`;

  return (
    <li className="space-y-4 p-4 sm:p-6" aria-label={canal.label}>
      <div className="flex items-center gap-2">
        {logo && (
          <Image src={logo} alt="" width={20} height={20} className="size-5 shrink-0 object-contain" />
        )}
        <h3 className="text-sm font-medium">{canal.label}</h3>
      </div>

      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          type="checkbox"
          name={campoEncendida(canal.channel)}
          checked={encendida}
          onChange={(e) => onCambiar(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-primary"
        />
        <span>
          <span className="block text-sm">
            Volver a encender el agente en los chats apagados de {canal.label}
          </span>
          <span className="block text-xs text-muted-foreground">
            Cuando apagas el agente en un chat, vuelve a quedar disponible pasado el tiempo
            de abajo.
          </span>
        </span>
      </label>

      {!encendida && (
        <p className="text-xs text-muted-foreground">
          Los chats de {canal.label} en los que apaguen el agente seguiran apagados hasta que
          alguien lo encienda manualmente. El agente continuara atendiendo normalmente los demas
          chats de {canal.label}.
        </p>
      )}

      <div className="max-w-xs">
        <Field
          label="Encenderlo de nuevo tras"
          htmlFor={idHoras}
          hint={`Horas desde que se apago. Sugerido: ${settings.suggestedHours} horas.`}
          error={error}
        >
          <Input
            name={campoHoras(canal.channel)}
            type="number"
            min={settings.minHours}
            max={settings.maxHours}
            defaultValue={canal.hours}
            required
          />
        </Field>
      </div>
    </li>
  );
}
