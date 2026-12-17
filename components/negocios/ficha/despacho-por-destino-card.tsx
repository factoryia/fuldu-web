"use client";

import { useState, useTransition } from "react";
import { Loader2, Route } from "lucide-react";

import { cambiarDespachoPorDestinoAction } from "@/lib/actions/plataforma";
import type { DispatchStatus } from "@/lib/admin/reglas-de-despacho";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

const MODO: Record<DispatchStatus["inventoryMode"], string> = {
  SIN_UBICACIONES: "Sin ubicaciones (inventario global)",
  ACTIVAS: "Por ubicaciones",
  CON_LUCIA: "Desde Lucia",
  VIEJAS: "Ubicaciones desactualizadas",
};

/**
 * Superadmin > ficha del negocio > Modulos: autorizar la asignacion y despacho por destino (V305).
 *
 * Autorizar NO es encender: el negocio puede configurar reglas y simular, y las ventas siguen descontando como
 * siempre. El estado operativo se muestra aparte y en esta fase es siempre "Apagado". Lo que se ve es lo que respondio
 * el backend; si el cambio falla, el interruptor se queda donde estaba.
 */
export function DespachoPorDestinoCard({
  businessId,
  inicial,
}: {
  businessId: string;
  inicial: DispatchStatus | string;
}) {
  const [estado, setEstado] = useState<DispatchStatus | null>(typeof inicial === "string" ? null : inicial);
  const [error, setError] = useState<string | null>(null);
  const [guardando, guardar] = useTransition();

  if (estado === null) {
    return (
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-medium">Asignacion y despacho por destino</h2>
        <Alert variant="error" title="No se pudo leer su estado" className="mt-3">
          {typeof inicial === "string" ? inicial : null}
        </Alert>
      </section>
    );
  }

  const actual = estado;
  // Sin Tienda no se puede autorizar (el inventario vive alli); revocar si se puede siempre.
  const bloqueado = guardando || (!actual.authorized && !actual.catalogEnabled);

  function cambiar() {
    if (bloqueado) return;
    const autorizar = !actual.authorized;
    guardar(async () => {
      const r = await cambiarDespachoPorDestinoAction(businessId, autorizar);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setError(null);
      setEstado(r.estado);
      toast(
        r.estado.authorized
          ? "Autorizada para configuracion y simulacion. Las ventas siguen como siempre."
          : "Autorizacion revocada. Las reglas guardadas se conservan.",
        "success",
      );
    });
  }

  return (
    <section aria-labelledby="despacho-por-destino" className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="despacho-por-destino" className="flex flex-wrap items-center gap-2 text-sm font-medium">
            <Route className="size-4 text-muted-foreground" aria-hidden />
            Asignacion y despacho por destino
            <Badge variant={actual.authorized ? "success" : "neutral"}>
              {actual.authorized ? "Autorizada para configurar" : "No autorizada"}
            </Badge>
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Permite que el negocio configure desde que ubicaciones de inventario se abasteceria un pedido segun su
            destino, y que lo simule. No cambia todavia el descuento de las ventas.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={actual.authorized}
          aria-label="Autorizar asignacion y despacho por destino"
          aria-busy={guardando || undefined}
          disabled={bloqueado}
          onClick={cambiar}
          className={cn(
            "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
            "disabled:cursor-not-allowed disabled:opacity-60",
            actual.authorized ? "bg-primary" : "bg-muted",
          )}
        >
          <span
            aria-hidden
            className={cn(
              "inline-flex size-5 items-center justify-center rounded-full bg-background shadow transition-transform",
              actual.authorized ? "translate-x-5" : "translate-x-0.5",
            )}
          >
            {guardando && <Loader2 className="size-3 animate-spin text-muted-foreground" />}
          </span>
        </button>
      </div>

      <dl className="mt-4 grid grid-cols-[max-content_1fr] gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted-foreground">Configuracion</dt>
        <dd>{actual.configured ? (actual.complete ? "Completa" : "En construccion") : "Sin configurar"}</dd>
        <dt className="text-muted-foreground">Estado operativo</dt>
        <dd>Apagado: las ventas usan el descuento de siempre</dd>
        <dt className="text-muted-foreground">Inventario</dt>
        <dd>{MODO[actual.inventoryMode]}</dd>
      </dl>

      {!actual.catalogEnabled && (
        <Alert variant="warning" title="Requiere el modulo Productos (Tienda)" className="mt-3">
          El inventario por ubicaciones vive en la Tienda. Enciende primero el modulo Productos para este negocio.
        </Alert>
      )}
      {actual.catalogEnabled && !actual.inventoryCompatible && (
        <Alert variant="warning" title="Inventario no compatible" className="mt-3">
          El motor solo trabaja con existencias por ubicacion que sean la fuente (no las de Lucia ni unas
          desactualizadas). Se puede autorizar para preparar reglas, pero no se podra simular.
        </Alert>
      )}
      {actual.authorized && actual.pending.length > 0 && (
        <Alert variant="info" title="Pendiente en el negocio" className="mt-3">
          <ul className="list-disc space-y-0.5 pl-4">
            {actual.pending.slice(0, 6).map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Alert>
      )}

      <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
        <li>Autorizar no activa el comportamiento real: el cobro sigue descontando en el orden de siempre.</li>
        <li>Nada de esto se le muestra al cliente: las ubicaciones internas son solo del equipo.</li>
        <li>Al revocarla no se borra nada: grupos y reglas se conservan para cuando se vuelva a autorizar.</li>
      </ul>

      {error && (
        <Alert variant="error" title="No se guardo el cambio" className="mt-3">
          {error}
        </Alert>
      )}
    </section>
  );
}
