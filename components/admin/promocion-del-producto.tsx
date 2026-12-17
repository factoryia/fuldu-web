"use client";

import { useId, useRef, useState } from "react";

import { simularProductoAction, type ResultadoDelGuardado } from "@/lib/actions/productos";
import { formatCop } from "@/lib/format";
import {
  conDecision,
  ESTADO_DE_PROMOCION,
  MOTIVO_DE_INVALIDEZ,
  MOTIVO_DE_SUSPENSION,
} from "@/lib/promocion-ante-precio";
import { borradorDe, conLaPromocion, promocionDelBorrador, type Borrador } from "@/lib/promocion-editable";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminSection } from "@/components/admin/admin-section";
import { EditorDePromocion } from "@/components/admin/editor-de-promocion";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import type {
  DisponibilidadDePromociones,
  EstadoDePromocion,
  Product,
  ProductPromotion,
  PromotionInput,
} from "@/types";

/** Lo que se hara con la promocion al guardar el producto; null = nada (KEEP). */
type Pendiente = { accion: "SET"; borrador: Borrador } | { accion: "REMOVE" } | null;

/** El resultado de previsualizar lo pendiente, atado a lo que se previsualizo. */
type Calculo =
  | { para: string; estado: "calculando" }
  | { para: string; estado: "listo"; resultado: ResultadoDelGuardado }
  | { para: string; estado: "error"; error: string; code?: string };

const VARIANTE: Record<EstadoDePromocion, "success" | "warning" | "danger" | "neutral"> = {
  VIGENTE: "success",
  PROGRAMADA: "neutral",
  INACTIVA: "neutral",
  VENCIDA: "neutral",
  SUSPENDIDA: "warning",
  INVALIDA: "danger",
};

function vigencia(p: ProductPromotion): string | null {
  if (p.startsOn && p.endsOn) return `Del ${p.startsOn} al ${p.endsOn}`;
  if (p.startsOn) return `Desde el ${p.startsOn}`;
  if (p.endsOn) return `Hasta el ${p.endsOn}`;
  return null;
}

/**
 * La promocion de un producto en su formulario (F8): consultarla, crearla,
 * editarla entera, activarla o desactivarla y retirarla.
 *
 * Una promocion por producto (o variante): la de este, no la del grupo. Lo
 * que se decide aqui viaja con el formulario (promotionAction y promotion) y
 * se guarda junto con el producto, en una peticion. Previsualizar lo calcula
 * el servidor con las mismas reglas que al guardar: la pantalla no cuenta
 * precios. Los errores son los del servidor, con su mensaje.
 */
export function PromocionDelProducto({
  businessId,
  producto,
  disponibilidad,
  datosDelProducto,
  error,
}: {
  businessId: string;
  /** null al agregar un producto. */
  producto: Product | null;
  /** null si no se pudo saber: se deja editar y el servidor decide al guardar. */
  disponibilidad: DisponibilidadDePromociones | null;
  /** El formulario del producto como esta ahora: lo que se previsualiza. */
  datosDelProducto: () => FormData;
  /** El error de la promocion que devolvio el ultimo guardado. */
  error?: string;
}) {
  const id = useId();
  const actual = producto?.promotion ?? null;
  const [pendiente, setPendiente] = useState<Pendiente>(null);
  const [calculo, setCalculo] = useState<Calculo | null>(null);
  // Solo cuenta la ultima previsualizacion pedida.
  const pedido = useRef(0);

  const sinModulo = disponibilidad?.blockers.some((b) => b.code === "SIN_MODULO_TIENDA") ?? false;
  const otrosBloqueos = disponibilidad?.blockers.filter((b) => b.code !== "SIN_MODULO_TIENDA") ?? [];
  const vigente = JSON.stringify(pendiente);
  const listo = calculo?.estado === "listo" && calculo.para === vigente ? calculo.resultado : null;

  // Lo que viaja con el formulario. La version aceptada es la que se
  // previsualizo: si las condiciones cambiaran, el servidor lo rechaza.
  const promocion: PromotionInput | string | null =
    pendiente?.accion === "SET"
      ? promocionDelBorrador(pendiente.borrador, listo?.promotion?.conditionsVersion ?? null)
      : null;

  async function previsualizar(p: Pendiente) {
    if (!p) return;
    const para = JSON.stringify(p);
    let promo: PromotionInput | null = null;
    if (p.accion === "SET") {
      const leida = promocionDelBorrador(p.borrador, null);
      if (typeof leida === "string") {
        setCalculo({ para, estado: "error", error: leida });
        return;
      }
      promo = leida;
    }
    const n = ++pedido.current;
    setCalculo({ para, estado: "calculando" });
    const r = await simularProductoAction(
      businessId,
      producto?.id ?? null,
      conDecision(datosDelProducto(), p.accion, promo, { conArchivos: false }),
    );
    if (n !== pedido.current) return;
    setCalculo(
      r.ok
        ? { para, estado: "listo", resultado: r.resultado }
        : { para, estado: "error", error: Object.values(r.fieldErrors ?? {})[0] ?? r.error, code: r.code },
    );
  }

  function empezar(p: Pendiente, conPrevisualizacion: boolean) {
    pedido.current++;
    setPendiente(p);
    setCalculo(null);
    if (conPrevisualizacion) void previsualizar(p);
  }

  function cambiar(parcial: Partial<Borrador>) {
    setPendiente((p) => (p?.accion === "SET" ? { accion: "SET", borrador: { ...p.borrador, ...parcial } } : p));
  }

  return (
    <AdminSection
      title="Promocion"
      description="Un descuento por porcentaje o por unidad para este producto (cada variante tiene la suya). Los precios los calcula mezzi, y lo que cambies aqui se guarda con el producto."
    >
      {pendiente && <input type="hidden" name="promotionAction" value={pendiente.accion} />}
      {promocion && typeof promocion !== "string" && (
        <input type="hidden" name="promotion" value={JSON.stringify(promocion)} />
      )}

      {sinModulo && (
        <Alert variant="info">
          {disponibilidad?.blockers.find((b) => b.code === "SIN_MODULO_TIENDA")?.message} No se pueden crear ni
          editar promociones; si este producto tiene una, se puede quitar.
        </Alert>
      )}
      {!sinModulo && otrosBloqueos.length > 0 && (
        <Alert variant="info">
          {otrosBloqueos.map((b) => b.message).join(" ")}
        </Alert>
      )}

      {actual ? (
        <div className="space-y-1.5 rounded-lg border border-border px-4 py-3 text-sm">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{actual.name}</span>
            <Badge variant={VARIANTE[actual.status]}>{ESTADO_DE_PROMOCION[actual.status]}</Badge>
          </p>
          <p>{actual.conditionsSummary}</p>
          {vigencia(actual) && <p className="text-muted-foreground">{vigencia(actual)}</p>}
          <p>
            <span className="text-muted-foreground">Con la promocion:</span> {conLaPromocion(actual)}
          </p>
          {actual.description && <p className="text-muted-foreground">{actual.description}</p>}
          {actual.suspendedReason && (
            <p className="text-xs">{MOTIVO_DE_SUSPENSION[actual.suspendedReason] ?? actual.suspendedReason}</p>
          )}
          {actual.invalidReason && (
            <p className="text-xs text-destructive">
              {MOTIVO_DE_INVALIDEZ[actual.invalidReason] ?? actual.invalidReason}
            </p>
          )}
          {actual.warnings.map((w) => (
            <p key={w.code + w.phrase} className="text-xs text-muted-foreground">
              {w.message}
            </p>
          ))}
          <p className="text-xs text-muted-foreground">
            {actual.accepted
              ? "Condiciones aceptadas."
              : "Condiciones sin aceptar: para activarla hay que aceptarlas."}
          </p>
        </div>
      ) : (
        !pendiente && <p className="text-sm text-muted-foreground">Este producto no tiene promocion.</p>
      )}

      {!pendiente && (
        <div className="flex flex-wrap gap-2">
          {!actual && (
            <AdminButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={sinModulo}
              onClick={() => empezar({ accion: "SET", borrador: borradorDe(null) }, false)}
            >
              Agregar promocion
            </AdminButton>
          )}
          {actual && (
            <>
              <AdminButton
                type="button"
                variant="secondary"
                size="sm"
                disabled={sinModulo}
                onClick={() => empezar({ accion: "SET", borrador: borradorDe(actual) }, false)}
              >
                Editar
              </AdminButton>
              <AdminButton
                type="button"
                variant="secondary"
                size="sm"
                disabled={sinModulo}
                onClick={() =>
                  empezar({ accion: "SET", borrador: { ...borradorDe(actual), activa: !actual.active } }, true)
                }
              >
                {actual.active ? "Desactivar" : "Activar"}
              </AdminButton>
              <AdminButton type="button" variant="secondary" size="sm" onClick={() => empezar({ accion: "REMOVE" }, true)}>
                Quitar
              </AdminButton>
            </>
          )}
        </div>
      )}

      {pendiente?.accion === "SET" && (
        <EditorDePromocion
          id={id}
          completo
          cambios={pendiente.borrador}
          onCambiar={cambiar}
          onPrevisualizar={() => void previsualizar(pendiente)}
          calculando={calculo?.estado === "calculando"}
        />
      )}
      {pendiente?.accion === "REMOVE" && (
        <Alert variant="info">
          Al guardar, este producto deja de tener la promocion y se cobra el precio de lista. Los pedidos ya hechos
          conservan lo que se cobro.
        </Alert>
      )}

      <div role="status" aria-live="polite" className="text-sm">
        {pendiente && calculo?.para === vigente && calculo.estado === "calculando" && (
          <p className="text-muted-foreground">Calculando con las reglas de mezzi…</p>
        )}
        {listo && (
          <div className="rounded-lg border border-border px-4 py-3">
            <p className="mb-1.5 font-medium">Asi quedaria (todavia no se ha guardado):</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              <dt className="text-muted-foreground">Precio de lista</dt>
              <dd>{formatCop(listo.priceCents)}</dd>
              <dt className="text-muted-foreground">Un cliente paga por una unidad</dt>
              <dd className="font-semibold">
                {listo.effectivePriceCents == null ? "—" : formatCop(listo.effectivePriceCents)}
              </dd>
              <dt className="text-muted-foreground">Promocion</dt>
              <dd>
                {listo.promotion
                  ? `${listo.promotion.name}, ${ESTADO_DE_PROMOCION[listo.promotion.status]}: ${conLaPromocion(listo.promotion)}`
                  : "ninguna"}
              </dd>
            </dl>
            {listo.promotion?.suspendedReason && (
              <p className="mt-1.5 text-xs">
                {MOTIVO_DE_SUSPENSION[listo.promotion.suspendedReason] ?? listo.promotion.suspendedReason}
              </p>
            )}
            {listo.promotion?.warnings.map((w) => (
              <p key={w.code + w.phrase} className="mt-1.5 text-xs text-muted-foreground">
                {w.message}
              </p>
            ))}
          </div>
        )}
        {pendiente && calculo?.para === vigente && calculo.estado === "error" && (
          <Alert variant="error">{calculo.error}</Alert>
        )}
        {pendiente?.accion === "SET" && typeof promocion === "string" && calculo?.para !== vigente && (
          <p className="text-muted-foreground">{promocion}</p>
        )}
        {pendiente?.accion === "SET" && !calculo && typeof promocion !== "string" && (
          <p className="text-muted-foreground">Pulsa Previsualizar para ver como queda antes de guardar.</p>
        )}
        {pendiente?.accion === "SET" && calculo && calculo.para !== vigente && typeof promocion !== "string" && (
          <p className="text-muted-foreground">Cambiaste la promocion: pulsa Previsualizar otra vez para ver como queda.</p>
        )}
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {pendiente && (
        <div className="flex flex-wrap items-center gap-2">
          <AdminButton type="button" variant="secondary" size="sm" onClick={() => empezar(null, false)}>
            Descartar cambios de la promocion
          </AdminButton>
          <span className="text-xs text-muted-foreground">
            {producto ? "Se guarda al pulsar Guardar." : "Se guarda al agregar el producto."}
          </span>
        </div>
      )}
    </AdminSection>
  );
}
