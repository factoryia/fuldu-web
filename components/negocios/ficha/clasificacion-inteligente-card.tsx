"use client";

import { useState, useTransition } from "react";
import { Loader2, Sparkles } from "lucide-react";

import { cambiarClasificacionInteligenteAction } from "@/lib/actions/plataforma";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import type { CustomerTypeClassificationStatus } from "@/types";

/**
 * Superadmin > ficha del negocio > Modulos: el interruptor de la clasificacion
 * inteligente de clientes (V285).
 *
 * Lo que se ve es siempre lo que respondio el backend: el interruptor no se
 * mueve hasta que el cambio quedo guardado, y si falla se queda donde estaba y
 * dice por que. Mientras se guarda no se puede volver a pulsar.
 */
export function ClasificacionInteligenteCard({
  businessId,
  inicial,
}: {
  businessId: string;
  /** El estado leido, o el motivo por el que no se pudo leer. */
  inicial: CustomerTypeClassificationStatus | string;
}) {
  const [estado, setEstado] = useState<CustomerTypeClassificationStatus | null>(
    typeof inicial === "string" ? null : inicial,
  );
  const [error, setError] = useState<string | null>(null);
  const [guardando, guardar] = useTransition();

  if (estado === null) {
    return (
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-medium">Clasificacion inteligente de clientes</h2>
        <Alert variant="error" title="No se pudo leer su estado" className="mt-3">
          {typeof inicial === "string" ? inicial : null}
        </Alert>
      </section>
    );
  }

  const actual = estado;
  // Sin Tienda no se puede encender (no habria clientes); apagar si se puede siempre.
  const bloqueado = guardando || (!actual.enabled && !actual.catalogEnabled);

  function cambiar() {
    if (bloqueado) return;
    const habilitar = !actual.enabled;
    guardar(async () => {
      const r = await cambiarClasificacionInteligenteAction(businessId, habilitar);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setError(null);
      setEstado(r.estado);
      toast(
        r.estado.enabled
          ? "Clasificacion inteligente activada para este negocio."
          : "Clasificacion inteligente desactivada. Las sugerencias que ya habia se conservan.",
        "success",
      );
    });
  }

  return (
    <section
      aria-labelledby="clasificacion-inteligente"
      className="rounded-xl border border-border bg-card p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="clasificacion-inteligente" className="flex items-center gap-2 text-sm font-medium">
            <Sparkles className="size-4 text-muted-foreground" aria-hidden />
            Clasificacion inteligente de clientes
            <Badge variant={actual.effective ? "success" : "neutral"}>
              {actual.enabled ? (actual.effective ? "Activada" : "Activada, sin efecto") : "Desactivada"}
            </Badge>
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Permite que la inteligencia artificial analice conversaciones y sugiera tipos de cliente segun los
            criterios configurados por el negocio. Las sugerencias requieren aprobacion administrativa antes de
            aplicarse.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={actual.enabled}
          aria-label="Habilitar clasificacion inteligente"
          aria-busy={guardando || undefined}
          disabled={bloqueado}
          onClick={cambiar}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
            "disabled:cursor-not-allowed disabled:opacity-60",
            actual.enabled ? "bg-primary" : "bg-muted",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "inline-flex size-5 items-center justify-center rounded-full bg-background shadow transition-transform",
              actual.enabled ? "translate-x-5" : "translate-x-0.5",
            )}
          >
            {guardando && <Loader2 className="size-3 animate-spin text-muted-foreground" />}
          </span>
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted-foreground">Tipos en modo Sugerencia</dt>
        <dd className="tabular-nums">{actual.suggestTypes}</dd>
        <dt className="text-muted-foreground">Sugerencias pendientes</dt>
        <dd className="tabular-nums">{actual.pendingSuggestions}</dd>
      </dl>

      {!actual.catalogEnabled && (
        <Alert variant="warning" title="Requiere el modulo Productos (Tienda)" className="mt-3">
          Los clientes y sus tipos viven en la Tienda. Enciende primero el modulo Productos para este negocio.
          {actual.enabled && " Mientras tanto, la clasificacion queda activada pero sin efecto."}
        </Alert>
      )}
      {actual.enabled && actual.catalogEnabled && !actual.businessActive && (
        <Alert variant="warning" title="El negocio no esta activo" className="mt-3">
          Mientras el negocio este suspendido no se analiza ninguna conversacion.
        </Alert>
      )}
      {actual.enabled && actual.effective && actual.suggestTypes === 0 && (
        <Alert variant="info" className="mt-3">
          El negocio todavia no tiene tipos de cliente en modo Sugerencia con criterio: no se evaluara nada hasta
          que los configure en Tienda &gt; Clientes &gt; Tipos de clientes.
        </Alert>
      )}

      <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
        <li>Puede generar consumo adicional de IA: cada conversacion analizada es una llamada al modelo del negocio.</li>
        <li>No modifica automaticamente el tipo de ningun cliente ni ningun precio: una persona aprueba cada sugerencia.</li>
        <li>Solo se consideran los tipos que el negocio puso en modo Sugerencia con un criterio.</li>
        <li>Al desactivarla no se borra nada: tipos, criterios e historial se conservan, y las sugerencias pendientes siguen visibles.</li>
      </ul>

      {error && (
        <Alert variant="error" title="No se guardo el cambio" className="mt-3">
          {error}
        </Alert>
      )}
    </section>
  );
}
