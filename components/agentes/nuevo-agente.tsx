"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Sparkles } from "lucide-react";

import { AgentCapabilities } from "./agent-capabilities";
import { AgentForm } from "./agent-form";
import { DescribeAgent } from "./describe-agent";
import { accionesDeLaSeleccion, accionesVisibles } from "@/lib/agente-acciones";
import type { AgentAction, AgentChannel, AgentDraft, AgentTools, AiAgent } from "@/types";

/**
 * Crear un agente, en una pagina y no en un dialogo.
 *
 * El manual es lo mas largo que se escribe en mezzi, y en un dialogo se
 * escribia a ciegas: la lista de lo que el agente puede hacer quedaba detras de
 * un paso previo, y al llegar al formulario ya no se veia. Aqui estan las dos
 * cosas a la vez: a la izquierda lo que este agente puede hacer -que cambia con
 * el canal que se elija a la derecha- y, si se quiere, la caja para que la IA
 * arme el borrador; a la derecha, el formulario.
 */
export function NuevoAgente({
  businessId,
  businessName,
  actions,
  herramientas = null,
  canalInicial,
  plantilla = null,
}: {
  businessId: string;
  businessName: string;
  actions: AgentAction[];
  /**
   * Lo que se puede elegir para el agente (fase 4), si quien lo crea puede ver y
   * asignar herramientas. null: no se eligen y el agente nace sin manuales
   * opcionales, como cualquier agente nuevo.
   */
  herramientas?: AgentTools | null;
  /** Viene de Cuentas (?canal=INSTAGRAM): el formulario arranca con el canal puesto. */
  canalInicial: AgentChannel | null;
  /** Elegida en Agentes > Plantillas: el formulario arranca con ella. */
  plantilla?: AgentDraft | null;
}) {
  const router = useRouter();
  const [channel, setChannel] = useState<AgentChannel | "">(canalInicial ?? "");
  const [borrador, setBorrador] = useState<AgentDraft | null>(plantilla);
  const [pedirALaIa, setPedirALaIa] = useState(false);
  // Un estado por herramienta, aqui arriba: lo comparten el formulario (que las
  // manda al crear) y la lista de la izquierda (que dice que puede hacer).
  // Empieza vacio: un agente nuevo no recibe ninguna manual opcional por defecto.
  const [seleccion, setSeleccion] = useState<Set<string>>(() => new Set());
  // Lo que se ensena es lo que el agente recibira de verdad: la seleccion solo
  // decide en GOBERNADO. En LEGADO y SOMBRA recibe todo lo que aplica, como
  // siempre, y lo elegido queda guardado para cuando el negocio cambie (fase 6).
  const gobernado = herramientas?.governanceMode === "GOBERNADO";
  const acciones = useMemo(
    () => (herramientas && gobernado ? accionesDeLaSeleccion(herramientas, seleccion) : accionesVisibles(actions)),
    [herramientas, gobernado, seleccion, actions],
  );

  function alternar(clave: string) {
    setSeleccion((antes) => {
      const despues = new Set(antes);
      if (despues.has(clave)) despues.delete(clave);
      else despues.add(clave);
      return despues;
    });
  }

  const nombreSugerido =
    channel === "INSTAGRAM" ? "Agente de Instagram"
      : channel === "FACEBOOK" ? "Agente de Facebook"
        : channel === "META" ? "Agente de WhatsApp" : "";

  // Con que arranca el formulario: el borrador de la IA si lo hay, y si no el
  // canal con un nombre para no empezar en blanco. Un agente de un canal nace
  // con la respuesta automatica encendida: se crea para que conteste.
  const inicial = {
    name: borrador?.name ?? nombreSugerido,
    role: borrador?.role ?? "",
    topics: borrador?.topics ?? "",
    tone: borrador?.tone ?? "CERCANO",
    instructions: borrador?.instructions ?? "",
    autoReply: channel !== "",
    channel: channel === "" ? null : channel,
  } as unknown as AiAgent;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <AgentCapabilities
          acciones={acciones}
          businessName={businessName}
          channel={channel === "" ? null : channel}
        />

        <div className="rounded-xl border border-border">
          <button
            type="button"
            onClick={() => setPedirALaIa((v) => !v)}
            aria-expanded={pedirALaIa}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <Sparkles className="size-4 text-primary" aria-hidden />
              Que la IA arme el manual
            </span>
            <ChevronDown
              className={`size-4 text-muted-foreground transition-transform ${pedirALaIa ? "rotate-180" : ""}`}
              aria-hidden
            />
          </button>
          {pedirALaIa && (
            <div className="border-t border-border p-4">
              <DescribeAgent
                businessId={businessId}
                businessName={businessName}
                acciones={acciones}
                channel={channel === "" ? null : channel}
                herramientasElegidas={herramientas && gobernado ? seleccion : null}
                sinLista
                onDraft={(d) => {
                  setBorrador(d);
                  setPedirALaIa(false);
                }}
              />
            </div>
          )}
        </div>
      </aside>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        {borrador && (
          <p className="mb-4 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs">
            {borrador === plantilla
              ? "Empezaste con una plantilla. Cambia lo que quieras y guardala cuando este a tu gusto."
              : "Este es el borrador que armo la IA. Revisalo -sobre todo lo que promete- y guardalo cuando este a tu gusto."}
          </p>
        )}
        <AgentForm
          key={borrador ? `borrador-${borrador.name}` : `canal-${channel}`}
          businessId={businessId}
          agent={inicial}
          channel={channel}
          onChannelChange={setChannel}
          herramientas={herramientas ? { vista: herramientas, seleccion, onAlternar: alternar } : undefined}
          onSaved={() => {
            router.push("/agentes");
            router.refresh();
          }}
        />
      </section>
    </div>
  );
}
