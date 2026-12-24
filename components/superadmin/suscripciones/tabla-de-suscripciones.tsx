"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { confirmar } from "@/lib/confirmar";
import {
  cancelarSuscripcionAction,
  reintentarCobroAction,
} from "@/lib/actions/suscripciones-de-la-plataforma";
import { dinero, fechaLarga } from "@/lib/cobro-del-plan";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { PlatformSubscriptionRow } from "@/types";

const ESTADO: Record<
  PlatformSubscriptionRow["status"],
  { etiqueta: string; clase: string }
> = {
  ACTIVE: {
    etiqueta: "Activa",
    clase: "border-[var(--success)]/30 text-[var(--success)]",
  },
  PAST_DUE: {
    etiqueta: "En mora",
    clase: "border-[var(--warning)]/30 text-[var(--warning)]",
  },
  PENDING: {
    etiqueta: "Sin tarjeta",
    clase: "border-border text-muted-foreground",
  },
  CANCELLED: {
    etiqueta: "Cancelada",
    clase: "border-border text-muted-foreground",
  },
};

/**
 * Las suscripciones de todos los negocios, con lo que hace falta para
 * cobrar: estado, proximo cobro (o reintento), ultimo error y dos acciones.
 */
export function TablaDeSuscripciones({
  filas,
}: {
  filas: PlatformSubscriptionRow[];
}) {
  const [verCanceladas, setVerCanceladas] = useState(false);
  const visibles = verCanceladas
    ? filas
    : filas.filter((f) => f.status !== "CANCELLED");
  const canceladas =
    filas.length - filas.filter((f) => f.status !== "CANCELLED").length;

  return (
    <section className="rounded-[var(--radius-lg)] border border-[var(--sa-border-soft)] bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
        <h2 className="font-medium">Suscripciones</h2>
        {canceladas > 0 && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={verCanceladas}
              onChange={(e) => setVerCanceladas(e.target.checked)}
            />
            Ver canceladas ({canceladas})
          </label>
        )}
      </div>
      {visibles.length === 0 ? (
        <p className="px-5 pb-6 text-sm text-muted-foreground">
          Todavia ningun negocio paga su plan con tarjeta.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-border text-left text-xs text-muted-foreground">
                <th className="px-5 py-2 font-medium">Negocio</th>
                <th className="px-3 py-2 font-medium">Estado</th>
                <th className="px-3 py-2 font-medium">Plan</th>
                <th className="px-3 py-2 font-medium">Proximo cobro</th>
                <th className="px-3 py-2 font-medium">Ultimo error</th>
                <th className="px-5 py-2 text-right font-medium">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((f) => (
                <Fila key={f.id} fila={f} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Fila({ fila: f }: { fila: PlatformSubscriptionRow }) {
  const router = useRouter();
  const [ocupado, hacer] = useTransition();
  const estado = ESTADO[f.status];
  const viva = f.status !== "CANCELLED";

  function reintentar() {
    hacer(async () => {
      const r = await reintentarCobroAction(f.id);
      if (r.ok) toast.success(r.message ?? "Listo.");
      else toast.error(r.message ?? "No se pudo reintentar.");
      router.refresh();
    });
  }

  async function cancelar() {
    if (
      !(await confirmar({
        titulo: `¿Cancelar la suscripción de ${f.businessName}?`,
        detalle: "Se deja de cobrar y se borra la tarjeta en Wompi.",
        accion: "Cancelar suscripción",
        cancelar: "Volver",
        peligro: true,
      }))
    ) {
      return;
    }
    hacer(async () => {
      const r = await cancelarSuscripcionAction(f.id);
      if (r.ok) toast.success("Suscripcion cancelada.");
      else toast.error(r.message ?? "No se pudo cancelar.");
      router.refresh();
    });
  }

  const proximo =
    f.status === "PAST_DUE"
      ? f.nextRetryAt
        ? `Reintento ${fechaLarga(f.nextRetryAt)}`
        : "Sin reintentos"
      : f.status === "ACTIVE" && f.nextChargeAt
        ? fechaLarga(f.nextChargeAt)
        : "—";

  return (
    <tr className="border-b border-border align-top last:border-0">
      <td className="px-5 py-3">
        <a
          href={`/negocios/${f.businessId}`}
          className="font-medium hover:underline"
        >
          {f.businessName}
        </a>
        <p className="text-xs text-muted-foreground">
          {f.customerEmail}
          {f.cardLastFour &&
            ` · ${(f.cardBrand ?? "Tarjeta").toUpperCase()} ···· ${f.cardLastFour}`}
        </p>
      </td>
      <td className="px-3 py-3">
        <span
          className={cn(
            "inline-flex rounded-full border px-2 py-0.5 text-xs font-medium",
            estado.clase,
          )}
        >
          {f.suspendedAt ? "Suspendida" : estado.etiqueta}
        </span>
        {f.status === "PAST_DUE" && (
          <p className="mt-1 text-xs text-muted-foreground">
            {f.failedAttempts} {f.failedAttempts === 1 ? "fallo" : "fallos"}
            {f.pastDueSince && ` desde ${fechaLarga(f.pastDueSince)}`}
            {!f.suspendedAt &&
              f.suspendsAt &&
              ` · se suspende el ${fechaLarga(f.suspendsAt)}`}
          </p>
        )}
      </td>
      <td className="px-3 py-3">
        <p>{f.planTitle ?? "—"}</p>
        <p className="text-xs text-muted-foreground">
          {dinero(f.priceCents, f.currency)}
          {f.periodMonths > 1 ? ` cada ${f.periodMonths} meses` : " al mes"}
        </p>
        {f.pendingPlanTitle && (
          <p className="text-xs text-muted-foreground">
            Pasa a {f.pendingPlanTitle} al renovar
          </p>
        )}
      </td>
      <td className="whitespace-nowrap px-3 py-3">{proximo}</td>
      <td className="max-w-xs px-3 py-3 text-xs text-muted-foreground">
        {f.lastChargeError ?? "—"}
      </td>
      <td className="whitespace-nowrap px-5 py-3 text-right">
        {viva && (
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={ocupado}
              onClick={reintentar}
            >
              Reintentar cobro
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={ocupado}
              onClick={cancelar}
            >
              Cancelar
            </Button>
          </div>
        )}
      </td>
    </tr>
  );
}
