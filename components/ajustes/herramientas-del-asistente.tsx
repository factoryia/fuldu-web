"use client";

import { useState } from "react";
import { ChevronRight, Loader2, Wrench } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { cambiarHerramienta } from "@/lib/actions/asistente-herramientas";
import { cn } from "@/lib/utils";
import type { AssistantTool } from "@/types";

/**
 * Que puede hacer el asistente de este negocio.
 *
 * La lista viene del backend tal cual: aqui no se decide que herramientas hay,
 * ni cuales aplican, ni cuales le habilito mezzi a este negocio. Apagar una la
 * quita de verdad del asistente -no se le llega a ofrecer al modelo-, asi que
 * este interruptor no esconde nada: quita.
 *
 * <b>Lo que no llega no se dibuja, y eso no es un filtro de esta pantalla.</b>
 * Una herramienta que mezzi no le habilito al negocio no viene en la lista, y
 * pedirla a mano responde 400: la jerarquia vive en el servidor, igual que la
 * de los modulos del producto. Aqui no hay una segunda comprobacion que
 * pudiera discrepar de la de alla.
 *
 * El estado se lleva en el cliente y no se recarga la pagina en cada cambio,
 * como en la lista de numeros de arriba: son pulsaciones de un segundo y un
 * refresco entero para eso se siente roto.
 */
export function HerramientasDelAsistente({
  businessId,
  iniciales,
}: {
  businessId: string;
  iniciales: AssistantTool[];
}) {
  const [herramientas, setHerramientas] = useState(iniciales);
  const [cambiando, setCambiando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function cambiar(h: AssistantTool) {
    if (cambiando) return;

    setError(null);
    setCambiando(h.key);
    try {
      const r = await cambiarHerramienta(businessId, h.key, !h.enabled);
      if (r.error) {
        // La herramienta se queda como estaba: si el servidor no lo guardo,
        // la pantalla no puede decir que si.
        setError(r.error);
        return;
      }
      // Se pinta lo que devolvio el servidor, no lo que se pidio.
      if (r.herramienta) {
        setHerramientas((lista) =>
          lista.map((x) => (x.key === r.herramienta!.key ? r.herramienta! : x)),
        );
      }
    } finally {
      setCambiando(null);
    }
  }

  if (herramientas.length === 0) {
    return (
      <EmptyState
        icon={Wrench}
        title="Sin herramientas todavia"
        description="Cuando conectes el correo, la agenda o subas documentos, apareceran aqui para que decidas cuales usa. Tambien pueden faltar porque todavia no las tienes habilitadas: escribenos y las revisamos."
      />
    );
  }

  return (
    <div className="space-y-3">
      {error && <Alert variant="error">{error}</Alert>}

      {/*
        Cada herramienta se pliega, con el mismo <details> de /seguimiento:
        con todas abiertas la seccion era la mas larga de la pagina, y lo que
        se busca de un vistazo es el nombre y si esta activa. Empiezan
        cerradas y cada una guarda su estado por separado, sin JavaScript. El
        contenido sigue montado al plegarla, asi que no se pierde nada.
      */}
      <ul className="space-y-3">
        {herramientas.map((h) => (
          <li key={h.key}>
            <details className="group [&_summary]:list-none">
              <summary className="-mx-2 cursor-pointer rounded-lg px-2 py-1.5 transition-colors hover:bg-accent/50">
                <h3 className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
                    aria-hidden
                  />
                  <span className={cn("min-w-0", !h.enabled && "text-muted-foreground")}>
                    {h.label}
                  </span>
                  {/* El estado se lee sin abrirla, como el contador de /seguimiento. */}
                  <span
                    className={cn(
                      "text-xs font-normal",
                      h.enabled ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {h.enabled ? "Activa" : "Apagada"}
                  </span>
                </h3>
              </summary>

              <div className="mt-2 flex items-start gap-3 rounded-xl border border-border px-4 py-3">
                <div className="min-w-0 flex-1">
                  {h.description && (
                    <p className="text-xs text-muted-foreground">{h.description}</p>
                  )}
                  {/*
                    Solo en las del equipo. Son las que de verdad abren algo del
                    negocio -el correo, los chats, las notas- y conviene que se
                    distingan de las de atender clientes antes de dejarlas puestas.
                  */}
                  {h.soloDelEquipo && (
                    <p className="mt-0.5 text-xs text-muted-foreground/70">
                      Entra a datos internos del negocio.
                    </p>
                  )}
                </div>

                {/*
                  El mismo interruptor que el de los numeros de arriba y el del
                  agente en la bandeja: es la misma pregunta -esto se usa o no- y
                  aprenderlo tres veces no tiene sentido.
                */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={h.enabled}
                  onClick={() => cambiar(h)}
                  disabled={cambiando !== null}
                  title={
                    h.enabled
                      ? "El asistente puede usarla. Pulsa para quitarsela."
                      : "El asistente no la tiene. Pulsa para devolversela."
                  }
                  aria-label={`${h.enabled ? "Deshabilitar" : "Habilitar"} ${h.label}`}
                  className={cn(
                    "flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5",
                    "text-[13px] font-medium transition-colors disabled:opacity-60",
                    h.enabled
                      ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
                      : "border-border text-muted-foreground hover:bg-accent",
                  )}
                >
                  {cambiando === h.key ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <span className="hidden sm:inline">
                      {h.enabled ? "Activa" : "Apagada"}
                    </span>
                  )}
                  <span
                    aria-hidden
                    className={cn(
                      "relative ml-0.5 inline-flex h-4 w-7 shrink-0 rounded-full transition-colors",
                      h.enabled ? "bg-primary" : "bg-muted-foreground/30",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 size-3 rounded-full bg-background transition-transform",
                        h.enabled ? "translate-x-3.5" : "translate-x-0.5",
                      )}
                    />
                  </span>
                </button>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
