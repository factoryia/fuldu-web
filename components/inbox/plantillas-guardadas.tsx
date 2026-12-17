"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { BookmarkPlus, ChevronDown, Trash2 } from "lucide-react";

import {
  borrarPlantillaAction,
  crearPlantillaAction,
  listarPlantillasAction,
} from "@/lib/actions/plantillas-guardadas";
import { toast } from "@/lib/toast";
import type { QuickReply } from "@/types";

/**
 * Las respuestas que el equipo guardo para no volver a escribirlas.
 *
 * <b>No son las plantillas de WhatsApp.</b> Aquellas las aprueba Meta y son lo
 * unico con lo que se puede escribir primero; estas son texto del equipo que se
 * pega en la caja y lo manda una persona.
 *
 * Se cargan al abrir el menu y no al pintar el hilo: son una ayuda para
 * escribir, y pedirlas en cada conversacion que se abre serian cientos de
 * consultas para algo que casi nadie usa en la mayoria de los chats.
 */
export function PlantillasGuardadas({
  businessId,
  scope = "INBOX",
  disabled,
  onElegir,
  textoActual,
}: {
  businessId: string;
  scope?: "INBOX" | "COMMENT";
  disabled?: boolean;
  onElegir: (texto: string) => void;
  /** Lo que hay escrito ahora, para poder guardarlo como plantilla. */
  textoActual?: () => string;
}) {
  const [abierto, setAbierto] = useState(false);
  const [plantillas, setPlantillas] = useState<QuickReply[] | null>(null);
  const [pending, startTransition] = useTransition();
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;

    function fuera(e: MouseEvent) {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    }
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, [abierto]);

  function abrir() {
    setAbierto((v) => !v);
    if (plantillas !== null) return;
    startTransition(async () => {
      const r = await listarPlantillasAction(businessId, scope);
      if (r.error) {
        toast.error(r.error);
        setPlantillas([]);
        return;
      }
      setPlantillas(r.plantillas ?? []);
    });
  }

  function guardarLoEscrito() {
    const texto = textoActual?.().trim() ?? "";
    if (texto === "") {
      toast.info("Escribe el mensaje primero y luego guardalo como plantilla.");
      return;
    }
    // El nombre sale de la primera linea: pedirlo en un dialogo aparte hace
    // que nadie guarde ninguna.
    const nombre = texto.split("\n")[0].slice(0, 60);
    startTransition(async () => {
      const r = await crearPlantillaAction(businessId, scope, nombre, texto);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      setPlantillas((previas) => (r.plantilla ? [r.plantilla, ...(previas ?? [])] : previas));
      toast.success("Guardada. La tienes en este mismo menu.");
    });
  }

  function borrar(id: string) {
    startTransition(async () => {
      const r = await borrarPlantillaAction(businessId, id);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      setPlantillas((previas) => (previas ?? []).filter((p) => p.id !== id));
    });
  }

  return (
    <div className="relative" ref={caja}>
      <button
        type="button"
        onClick={abrir}
        disabled={disabled}
        title="Respuestas guardadas"
        aria-label="Respuestas guardadas"
        aria-expanded={abierto}
        className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
      >
        <BookmarkPlus className="size-4" aria-hidden />
        <ChevronDown className="size-3" aria-hidden />
      </button>

      {abierto && (
        <div className="absolute bottom-10 left-0 z-20 w-80 rounded-xl border border-border bg-popover p-1.5 shadow-md">
          <div className="max-h-64 overflow-y-auto">
            {plantillas === null || (pending && plantillas.length === 0) ? (
              <p className="px-2 py-3 text-xs text-muted-foreground">Cargando...</p>
            ) : plantillas.length === 0 ? (
              <p className="px-2 py-3 text-xs text-muted-foreground">
                Todavia no hay ninguna. Escribe un mensaje y guardalo aqui para
                reutilizarlo.
              </p>
            ) : (
              plantillas.map((p) => (
                <div key={p.id} className="group flex items-start gap-1 rounded-lg hover:bg-accent">
                  <button
                    type="button"
                    onClick={() => {
                      onElegir(p.body);
                      setAbierto(false);
                    }}
                    className="min-w-0 flex-1 px-2 py-2 text-left"
                  >
                    <span className="block truncate text-sm">{p.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{p.body}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => borrar(p.id)}
                    title="Borrar plantilla"
                    aria-label={`Borrar ${p.title}`}
                    className="mt-2 mr-1 rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              ))
            )}
          </div>

          {textoActual && (
            <button
              type="button"
              onClick={guardarLoEscrito}
              disabled={pending}
              className="mt-1 w-full rounded-lg border-t border-border px-2 py-2 text-left text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
            >
              Guardar lo que escribi como plantilla
            </button>
          )}
        </div>
      )}
    </div>
  );
}
