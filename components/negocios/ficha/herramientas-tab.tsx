"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Wrench } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { setAssistantToolsAction } from "@/lib/actions/plataforma";
import { cn } from "@/lib/utils";
import type { PlatformAssistantTool } from "@/types";

/**
 * Que herramientas puede llegar a tener el asistente INTERNO de este negocio.
 *
 * Es la mitad de arriba de la misma jerarquia que {@link ModulosTab}: la
 * plataforma decide el maximo y el negocio elige dentro desde
 * /ajustes/asistente. Lo que se desmarca aqui desaparece de la pantalla del
 * dueno y deja de llegarle al asistente, aunque el la tuviera encendida.
 *
 * <h3>Esto NO toca al agente que atiende clientes</h3>
 *
 * Y hay que decirlo en la pantalla, no solo aqui. Diez de las herramientas
 * -agendar, registrar una PQRS, pasar a una persona, consultar la tienda- las
 * usan los DOS: el asistente interno del equipo y el agente que contesta a los
 * clientes por WhatsApp. Retirar "agendar cita" desde aqui se la quita al
 * primero y NO al segundo, que arma su lista por otro camino
 * (`GroundedAssistantAdapter`, que no pasa por esta configuracion).
 *
 * Sin avisarlo, un superadmin que quiera "quitarle agendar a este cliente"
 * marcaria la casilla, veria "Guardado" y el agente seguiria agendando: el
 * peor final posible, porque la pantalla habria dicho que si. Por eso cada
 * fila dice a quien alcanza, y el aviso de arriba lo repite en una linea.
 *
 * Que la politica se extienda o no al agente de clientes es una decision de
 * producto aparte -un agente que de pronto no puede agendar tiene que saber
 * que decir en su lugar-, ya anotada en `ModuleGuard` y fijada por los tests
 * de frontera de HerramientasApagadasNoLleganAlAsistenteTest.
 *
 * Conviene saber, al tomarla, que hoy ese agente no tiene NINGUNA seleccion:
 * `herramientasPara` no mira el agente, solo el negocio, y `AiAgent` no guarda
 * lista de herramientas. Asi que no es que se elijan en otro sitio -eso se
 * llego a escribir en este aviso y era falso-, es que no se eligen en ninguno.
 *
 * <b>No se reutiliza el ModulePicker</b>, aunque las dos pantallas sean
 * casillas con una descripcion debajo. Alli las opciones son siete, estan
 * escritas en el frontend y cada una tiene su icono; aqui salen del backend
 * -una herramienta se da de alta escribiendo una clase- y cada fila lleva
 * ademas lo que el dueno eligio, que es lo que dice si desmarcarla le quita
 * algo hoy o no le cambia nada. Meter las dos cosas en el mismo componente
 * habria sido un picker con la mitad de las props apagadas segun quien lo use.
 *
 * <b>Se guarda con un boton, no al marcar.</b> Retirar una herramienta puede
 * quitarle al cliente algo que estaba usando, asi que no puede ocurrir por un
 * clic de paso. El boton solo se enciende cuando de verdad cambio algo.
 */
export function HerramientasTab({
  businessId,
  iniciales,
}: {
  businessId: string;
  iniciales: PlatformAssistantTool[];
}) {
  const [herramientas, setHerramientas] = useState(iniciales);
  const [seleccion, setSeleccion] = useState<string[]>(
    iniciales.filter((h) => h.allowed).map((h) => h.key),
  );
  const [guardando, guardar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  const permitidasAhora = herramientas.filter((h) => h.allowed).map((h) => h.key);
  const cambio = !mismasClaves(seleccion, permitidasAhora);

  if (herramientas.length === 0) {
    return (
      <EmptyState
        icon={Wrench}
        title="Sin herramientas para este negocio"
        description="Ninguna de las herramientas del asistente aplica a este negocio todavia. Aparecen cuando conecta el correo, la agenda o su tienda."
      />
    );
  }

  const toggle = (key: string) =>
    setSeleccion((antes) => {
      setGuardado(false);
      setError(null);
      return antes.includes(key) ? antes.filter((k) => k !== key) : [...antes, key];
    });

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-medium">Herramientas del asistente interno</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Lo que el asistente interno de este negocio puede llegar a hacer: el
          que responde en la pantalla del Asistente y a los celulares
          autorizados. De lo que se marque aqui, el dueno elige despues cuales
          quiere encendidas desde sus Ajustes. Lo que se desmarque deja de
          salirle en esa pantalla y deja de llegarle al asistente: no es solo
          esconder un interruptor.
        </p>

        {/*
          El limite del alcance, arriba y no en letra pequena al final. Varias
          de estas herramientas las usa tambien el agente que atiende clientes,
          y ese arma su lista por otro camino: desmarcarlas aqui NO se las
          quita. Sin esta linea, quien quiera cortarle "agendar" a un cliente
          marcaria la casilla, leeria "Guardado" y el agente seguiria agendando.

          Y no se manda a soporte a ninguna otra pantalla, porque no la hay: el
          agente de atencion recibe TODAS las que apliquen al negocio y no sean
          de uso interno, sin ninguna seleccion de por medio. Prometer un sitio
          donde recortarlas seria peor que decir que no lo hay.
        */}
        <p className="mt-2 rounded-lg border border-border bg-accent/40 px-3 py-2 text-xs text-muted-foreground">
          <b className="font-medium text-foreground">No cambia el agente que
          atiende clientes.</b>{" "}
          Las marcadas como &quot;tambien el agente de clientes&quot; le siguen
          llegando a ese agente aunque se desmarquen aqui. Ese agente recibe
          todas las que apliquen al negocio y no sean de uso interno, y hoy no
          hay donde recortarle esa lista.
        </p>

        <ul className="mt-4 space-y-2">
          {herramientas.map((h) => {
            const marcada = seleccion.includes(h.key);
            return (
              <li key={h.key}>
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 transition-colors",
                    marcada ? "border-primary/30 bg-primary/5" : "border-border hover:bg-accent",
                    guardando && "cursor-default opacity-60",
                  )}
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                    checked={marcada}
                    onChange={() => toggle(h.key)}
                    disabled={guardando}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {h.label}
                      {/*
                        A quien alcanza desmarcar esta fila, que es lo que no
                        se puede deducir mirando la casilla.

                        Las del equipo abren algo del negocio -el correo, los
                        chats, las notas- y solo las tiene el asistente
                        interno: desmarcarla la quita del todo. Las otras las
                        usa TAMBIEN el agente de clientes, que no pasa por esta
                        configuracion, asi que desmarcarla la quita solo de un
                        lado. Son dos consecuencias distintas y la pantalla no
                        puede pintarlas igual.
                      */}
                      {h.soloDelEquipo ? (
                        <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          Datos internos
                        </span>
                      ) : (
                        <span
                          className="rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
                          title="Tambien la usa el agente que atiende clientes. Desmarcarla aqui no se la quita a ese agente."
                        >
                          Tambien el agente de clientes
                        </span>
                      )}
                    </span>
                    {h.description && (
                      <span className="block text-xs text-muted-foreground">
                        {h.description}
                      </span>
                    )}
                    {/*
                      Lo que eligio el DUENO, que no es lo mismo que lo que
                      decide esta pantalla. Sin esto, desmarcar una no dice si
                      se le esta quitando algo que estaba usando o si no le
                      cambia nada hoy, y es justo lo que decide si hay que
                      avisarle antes.
                    */}
                    <span className="mt-0.5 block text-[11px] text-subtle">
                      {h.enabled
                        ? "El dueno la tiene encendida."
                        : "El dueno la tiene apagada en sus Ajustes."}
                    </span>
                    <span className="block font-mono text-[11px] text-subtle">{h.key}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
          {guardado && !cambio && (
            <span className="flex items-center gap-1.5 text-xs text-[var(--success)]">
              <Check className="size-3.5" aria-hidden />
              Guardado
            </span>
          )}

          {cambio && !guardando && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSeleccion(permitidasAhora);
                setError(null);
              }}
            >
              Descartar
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            disabled={!cambio || guardando}
            onClick={() =>
              guardar(async () => {
                const r = await setAssistantToolsAction(businessId, seleccion);
                // Se pinta lo que devolvio el servidor, no lo que se pidio: un
                // estado distinto del esperado se tiene que ver en la pantalla
                // en vez de quedarse bonito aqui y falso en el servidor.
                if (r.herramientas) {
                  setHerramientas(r.herramientas);
                  setSeleccion(r.herramientas.filter((h) => h.allowed).map((h) => h.key));
                }
                if (r.error) {
                  setError(r.error);
                  return;
                }
                setError(null);
                setGuardado(true);
              })
            }
          >
            {guardando && <Loader2 className="mr-2 size-3.5 animate-spin" aria-hidden />}
            Guardar cambios
          </Button>
        </div>

        {error && (
          <Alert variant="error" title="No se guardaron los cambios" className="mt-3">
            {error}
          </Alert>
        )}
      </section>

      <p className="px-1 text-xs text-subtle">
        El cambio queda en el registro del negocio, firmado como soporte de la
        plataforma. El dueno puede verlo desde sus Ajustes: una herramienta que
        deja de tener sin haberla apagado el tiene que poder explicarse.
      </p>
    </div>
  );
}

/**
 * Si dos listas de claves son la misma, sin importar el orden.
 *
 * Comparar el orden dejaria el boton encendido despues de marcar y desmarcar la
 * misma casilla, que es como se acaba mandando un cambio que no cambia nada.
 */
function mismasClaves(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((k) => b.includes(k));
}
