"use client";

import { useActionState, useEffect, useState } from "react";
import { Bot, MessageSquareWarning } from "lucide-react";

import { saveAgentAction, type AgentFormState } from "@/lib/actions/agents";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { TonePicker } from "./tone-picker";
import { AvisoDeTransicion, SelectorDeHerramientas } from "./herramientas-del-agente";
import { AGENT_CHANNELS, type AgentChannel, type AgentTone, type AgentTools, type AiAgent } from "@/types";

const initialState: AgentFormState = {};

/**
 * Alta y edicion de un agente.
 *
 * Los tres bloques siguen el orden en que se piensa un agente: quien es, como
 * suena, y que puede y no puede hacer. El interruptor de respuesta automatica
 * va al final y con aviso, porque es el unico control de esta pantalla que
 * tiene efecto sobre clientes reales.
 */
export function AgentForm({
  businessId,
  agent,
  onSaved,
  channel: canalControlado,
  onChannelChange,
  herramientas,
}: {
  businessId: string;
  agent?: AiAgent;
  onSaved?: () => void;
  /** Si la pantalla de alta quiere saber el canal al momento -para la lista de al lado-. */
  channel?: AgentChannel | "";
  onChannelChange?: (c: AgentChannel | "") => void;
  /**
   * Solo en el alta y con permiso (fase 4): las herramientas manuales que se le
   * eligen. Se guardan con el agente en la misma transaccion. Al editar no se
   * pasa: las herramientas se cambian aparte y guardar el agente no las toca.
   */
  herramientas?: { vista: AgentTools; seleccion: ReadonlySet<string>; onAlternar: (clave: string) => void };
}) {
  const action = saveAgentAction.bind(null, businessId, agent?.id ?? null);
  const [state, formAction, pending] = useActionState(action, initialState);
  const [tone, setTone] = useState<AgentTone>(agent?.tone ?? "CERCANO");
  const [autoReply, setAutoReply] = useState(agent?.autoReply ?? false);
  const [canalPropio, setCanalPropio] = useState<AgentChannel | "">(
    (state.values?.channel as AgentChannel | "" | undefined) ?? agent?.channel ?? "",
  );
  const channel = canalControlado ?? canalPropio;
  const setChannel = (c: AgentChannel | "") => {
    setCanalPropio(c);
    onChannelChange?.(c);
  };
  const canal = AGENT_CHANNELS.find((c) => c.id === channel) ?? AGENT_CHANNELS[0];

  useEffect(() => {
    if (state.savedAt) onSaved?.();
  }, [state.savedAt, onSaved]);

  return (
    <form action={formAction} className="space-y-6">
      {state.error && <Alert variant="error">{state.error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Nombre"
          htmlFor="name"
          hint="Como lo llamas tu, no lo ve el cliente."
          error={state.fieldErrors?.name}
        >
          <Input
            id="name"
            name="name"
            placeholder="Atencion al cliente"
            defaultValue={state.values?.name ?? agent?.name}
            required
          />
        </Field>

        <Field label="Funcion" htmlFor="role" hint="Para que sirve, en una linea.">
          <Input
            id="role"
            name="role"
            placeholder="resolver dudas sobre pedidos y envios"
            defaultValue={state.values?.role ?? agent?.role}
          />
        </Field>
      </div>

      {/*
        El canal va antes que los temas: decide QUE atiende este agente, y los
        temas solo importan para repartir entre agentes del mismo canal.
      */}
      <Field label="Canal" htmlFor="channel" hint={canal.hint}>
        <SelectNative
          id="channel"
          name="channel"
          value={channel}
          onChange={(e) => setChannel(e.target.value as AgentChannel | "")}
        >
          {AGENT_CHANNELS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </SelectNative>
      </Field>

      <Field
        label="De que se ocupa"
        htmlFor="topics"
        hint="Separa los temas con comas. Solo importa si tienes varios agentes: es lo que decide cual atiende cada mensaje."
      >
        <Input
          id="topics"
          name="topics"
          maxLength={500}
          placeholder="pedidos, envios, devoluciones, horarios"
          defaultValue={state.values?.topics ?? agent?.topics}
        />
      </Field>

      <TonePicker value={tone} onChange={setTone} />

      <Field
        label="Comportamiento"
        htmlFor="instructions"
        hint="Lo que debe hacer y lo que no. Incluye cuando poner cada etiqueta: el agente las marca solo, con los nombres de Seguimiento."
        error={state.fieldErrors?.instructions}
      >
        <textarea
          id="instructions"
          name="instructions"
          rows={7}
          maxLength={30000}
          defaultValue={state.values?.instructions ?? agent?.instructions}
          placeholder={channel === "INSTAGRAM" || channel === "FACEBOOK"
            ? `Ejemplos para un agente de ${channel === "INSTAGRAM" ? "Instagram" : "Facebook"}:

- Si comentan pidiendo informacion, contesta el comentario en una frase y escribeles al interno con el detalle.
- Si preguntan precio en un comentario, no lo des en publico: mandalo al mensaje directo.
- Si quieren cotizar o agendar, pasalos a nuestro WhatsApp: escribenos al 300 123 4567.
- Si se quejan, no contestes en publico: deja el comentario para una persona.
- No prometas plazos ni descuentos.`
            : `Ejemplos de lo que puedes escribir aqui:

- Si preguntan por el estado de un pedido, pide el numero de pedido antes de responder.
- Si el cliente se queja de un producto o de una entrega, marca el chat como Reclamo.
- Si pide precio o quiere comprar, marca el chat como Pedido.
- No des descuentos ni prometas plazos de entrega.
- Si el cliente esta molesto, pasa la conversacion a una persona.
- Los domingos estamos cerrados: no agendes nada ese dia.`}
          className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        />
      </Field>

      {herramientas && !agent?.id && (
        <section className="space-y-3 rounded-xl border border-border p-4" aria-label="Herramientas del agente">
          <div>
            <h3 className="text-sm font-medium">Herramientas del agente</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {herramientas.vista.governanceMode === "GOBERNADO"
                ? "Elige las que necesita. Ninguna viene marcada: un agente nuevo solo tiene las que elijas, ademas de " +
                  "pasar a una persona y las que dependen de su configuracion."
                : "Elige las que necesita. Mientras este negocio no este GOBERNADO, el agente recibira todo lo que " +
                  "aplica, como hasta ahora; lo que elijas queda guardado para entonces."}
            </p>
          </div>
          <AvisoDeTransicion
            modo={herramientas.vista.governanceMode}
            herenciaPendiente={
              herramientas.vista.governanceMode !== "GOBERNADO" &&
              herramientas.vista.businessInheritance.status !== "COMPLETA" &&
              herramientas.vista.businessInheritance.status !== "NO_APLICA"
            }
          />
          <input type="hidden" name="conHerramientas" value="1" />
          {[...herramientas.seleccion].map((k) => (
            <input key={k} type="hidden" name="tools" value={k} />
          ))}
          <SelectorDeHerramientas
            vista={herramientas.vista}
            seleccion={herramientas.seleccion}
            onAlternar={herramientas.onAlternar}
            bloqueado={pending}
          />
        </section>
      )}

      {herramientas && !agent?.id && herramientas.vista.governanceMode === "GOBERNADO" && autoReply &&
        herramientas.seleccion.size === 0 && (
          <p
            role="note"
            data-sin-herramientas
            className="rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/10 p-3 text-xs leading-relaxed"
          >
            Va a contestar solo y no tiene ninguna herramienta elegida: en este negocio solo podra pasar el chat a
            una persona y lo que salga de su configuracion. Si tiene que agendar, cotizar o consultar algo, eligelo
            arriba. No se activa nada por ti.
          </p>
        )}

      {/*
        Fuera del <Field> a proposito: no es un campo mas, es el interruptor
        que decide si esto habla con clientes reales o solo con el asesor.
      */}
      <div className="rounded-xl border border-border p-4">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="autoReply"
            checked={autoReply}
            onChange={(e) => setAutoReply(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 rounded border-input accent-[var(--primary)]"
          />
          <span>
            <span className="text-sm font-medium">Responder automaticamente</span>
            <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
              Si lo dejas apagado, el agente redacta la respuesta y tu asesor decide si la
              envia. Encendido, contesta al cliente sin que nadie lo revise.
            </span>
          </span>
        </label>

        {autoReply && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/10 p-3">
            <MessageSquareWarning
              className="mt-0.5 size-4 shrink-0 text-[var(--warning)]"
              aria-hidden
            />
            <p className="text-xs leading-relaxed">
              Antes de encenderlo, pruebalo abajo con las preguntas que mas te hacen. Lo que
              conteste le llegara a tus clientes tal cual.
            </p>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" loading={pending}>
          <Bot aria-hidden />
          {agent?.id ? "Guardar cambios" : "Crear agente"}
        </Button>
      </div>
    </form>
  );
}
