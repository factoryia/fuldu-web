"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { Check } from "lucide-react";

import { saveContextResetAction, type ContextResetState } from "@/lib/actions/context-reset";
import {
  campoCantidad,
  campoEncendido,
  campoHoras,
  campoPlazo,
  campoUnidad,
  PERSONALIZADO,
  PLAZOS_SUGERIDOS,
  plazoInicial,
} from "@/lib/context-reset-campos";
import { CHANNEL_LOGO } from "@/lib/cuentas";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { ContextResetChannel, ContextResetSettings } from "@/types";

const initial: ContextResetState = {};

/** Solo el dibujo: que logo lleva cada canal. Un canal que no este aqui sale sin logo. */
const LOGO: Record<string, string> = {
  WHATSAPP: CHANNEL_LOGO.whatsapp,
  INSTAGRAM: CHANNEL_LOGO.instagram,
  FACEBOOK: CHANNEL_LOGO.facebook,
  EMAIL: CHANNEL_LOGO.gmail,
};

/**
 * El reinicio del contexto comercial por inactividad (V264), canal por canal.
 *
 * Una fila por cada canal conectado, apagada por defecto. Formulario aparte,
 * con su propio boton, como la retoma: es otra decision y otra configuracion
 * que el cierre automatico, y compartir el guardar haria que encender una
 * pareciera encender la otra.
 *
 * El plazo se elige entre los sugeridos (12, 24, 48 o 72 horas) o se escribe
 * en horas o en dias. Se guarda siempre en horas.
 */
export function ContextResetForm({
  businessId,
  settings,
}: {
  businessId: string;
  settings: ContextResetSettings;
}) {
  // Sin `channels` es un backend de antes, en el rato del despliegue en que la
  // pantalla nueva llega primero: no se rompe, no ensena filas.
  const conectados = (settings.channels ?? []).filter((c) => c.connected);
  const [state, formAction, pending] = useActionState(
    saveContextResetAction.bind(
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
        <Alert variant="success">Guardado. Aplica desde el siguiente mensaje de cada cliente.</Alert>
      )}

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Reinicio del contexto por inactividad</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Permite iniciar una nueva atencion comercial cuando un cliente vuelve a escribir despues
            de un tiempo sin actividad. El historial y los pedidos registrados se conservan.
          </p>
        </header>

        {conectados.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground sm:p-6">
            Cuando conectes un canal podras decidir aqui si una conversacion retomada empieza una
            atencion nueva.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {conectados.map((canal) => (
              <FilaDeCanal
                key={canal.channel}
                canal={canal}
                encendido={encendidos[canal.channel] ?? false}
                onCambiar={(v) => setEncendidos((antes) => ({ ...antes, [canal.channel]: v }))}
                settings={settings}
                error={state.fieldErrors?.[campoHoras(canal.channel)]}
              />
            ))}
          </ul>
        )}

        <div className="border-t border-border p-4 sm:p-6">
          <Alert variant="info">
            No cierra ni archiva la conversacion y no le escribe a nadie: cuando el cliente vuelve a
            escribir pasado ese tiempo, el agente empieza de cero lo comercial (productos mostrados,
            busquedas, rechazos y el municipio de envio sin confirmar). El historial y los pedidos
            registrados <strong>se conservan</strong>, y si quedo un pedido sin confirmar el agente le
            pregunta al cliente si quiere continuarlo. Es distinto del cierre automatico de arriba,
            que archiva la conversacion, y de la retoma del agente.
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
  encendido,
  onCambiar,
  settings,
  error,
}: {
  canal: ContextResetChannel;
  encendido: boolean;
  onCambiar: (encendido: boolean) => void;
  settings: ContextResetSettings;
  error?: string;
}) {
  const logo = LOGO[canal.channel];
  const inicial = plazoInicial(canal.hours);
  const [plazo, setPlazo] = useState(inicial.plazo);
  const idPlazo = `contextResetPreset-${canal.channel}`;
  const idCantidad = `contextResetAmount-${canal.channel}`;
  const idUnidad = `contextResetUnit-${canal.channel}`;
  const personalizado = plazo === PERSONALIZADO;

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
          name={campoEncendido(canal.channel)}
          checked={encendido}
          onChange={(e) => onCambiar(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-primary"
        />
        <span>
          <span className="block text-sm">
            Empezar una atencion nueva cuando un cliente de {canal.label} vuelve a escribir
          </span>
          <span className="block text-xs text-muted-foreground">
            Cuenta desde el ultimo mensaje del cliente: lo que el negocio envie mientras tanto no
            reinicia nada.
          </span>
        </span>
      </label>

      {!encendido && (
        <p className="text-xs text-muted-foreground">
          Apagado: las conversaciones de {canal.label} conservan su contexto comercial sin importar
          cuanto tarde el cliente en volver, hasta que se cierren.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Tiempo sin actividad"
          htmlFor={idPlazo}
          hint={personalizado ? undefined : `Sugerido: ${settings.suggestedHours} horas.`}
          error={personalizado ? undefined : error}
        >
          <SelectNative
            name={campoPlazo(canal.channel)}
            value={plazo}
            onChange={(e) => setPlazo(e.target.value)}
          >
            {PLAZOS_SUGERIDOS.map((h) => (
              <option key={h} value={String(h)}>
                {h} horas{h === settings.suggestedHours ? " (sugerido)" : ""}
              </option>
            ))}
            <option value={PERSONALIZADO}>Personalizado</option>
          </SelectNative>
        </Field>

        {personalizado && (
          <div className="grid grid-cols-[1fr_auto] items-end gap-2">
            <Field
              label="Cuanto tiempo"
              htmlFor={idCantidad}
              hint={`Hasta ${Math.floor(settings.maxHours / 24)} dias.`}
              error={error}
            >
              <Input
                name={campoCantidad(canal.channel)}
                type="number"
                min={1}
                step={1}
                defaultValue={inicial.plazo === PERSONALIZADO ? inicial.cantidad : ""}
                required
              />
            </Field>
            <div className="space-y-1.5">
              <label htmlFor={idUnidad} className="sr-only">
                Unidad
              </label>
              <SelectNative
                id={idUnidad}
                name={campoUnidad(canal.channel)}
                defaultValue={inicial.plazo === PERSONALIZADO ? inicial.unidad : "hours"}
                className="w-28"
              >
                <option value="hours">horas</option>
                <option value="days">dias</option>
              </SelectNative>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}
