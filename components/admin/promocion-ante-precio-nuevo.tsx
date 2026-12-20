"use client";

import { useId, useRef, useState } from "react";

import {
  guardarProductoAction,
  simularProductoAction,
  type ProductoState,
  type ResultadoDelGuardado,
} from "@/lib/actions/productos";
import { formatCop } from "@/lib/format";
import { centavos } from "@/lib/precio-del-formulario";
import { conDecision, ESTADO_DE_PROMOCION } from "@/lib/promocion-ante-precio";
import { AdminButton } from "@/components/admin/admin-button";
import { EditorDePromocion } from "@/components/admin/editor-de-promocion";
import { cambiosDe, conLaPromocion, promocionDe, type Cambios } from "@/lib/promocion-editable";
import { Alert } from "@/components/ui/alert";
import { Dialog } from "@/components/ui/dialog";
import type { AccionDePromocion, Product, ProductPromotion, PromotionInput } from "@/types";

/** El resultado de simular una decision, atado a lo que se simulo. */
type Calculo =
  | { para: string; estado: "calculando" }
  | { para: string; estado: "listo"; resultado: ResultadoDelGuardado }
  | { para: string; estado: "error"; error: string; code?: string };

/** Lo que se simulo o se va a guardar: si cambia, el calculo de antes ya no vale. */
function clave(decision: AccionDePromocion, c: Cambios): string {
  return JSON.stringify({ decision, c: decision === "SET" ? c : null });
}

/**
 * Cambiar el precio de un producto con promocion (spec de promociones, F5):
 * que pasa con ESA promocion -la de este producto, no la de sus otras
 * variantes-, decidido antes de guardar.
 *
 * Cada decision se simula en el servidor con las mismas reglas que al
 * guardar: lo que se ensena como resultado es lo que calcula mezzi, nunca una
 * cuenta de la pantalla. Guardar solo se puede con un calculo bueno de la
 * decision tal como esta escrita, y va en UNA peticion junto con el precio
 * (el backend lo escribe todo o nada). Si guardar falla, el formulario de
 * atras sigue con lo que se escribio.
 */
export function PromocionAntePrecioNuevo({
  businessId,
  producto,
  promocion,
  datos,
  onGuardado,
  onVolver,
}: {
  businessId: string;
  producto: Product;
  promocion: ProductPromotion;
  /** El formulario del producto tal como se intento guardar. */
  datos: FormData;
  onGuardado: (estado: ProductoState) => void;
  onVolver: () => void;
}) {
  const id = useId();
  const [decision, setDecision] = useState<AccionDePromocion | null>(null);
  const [cambios, setCambios] = useState<Cambios>(() => cambiosDe(promocion));
  const [calculo, setCalculo] = useState<Calculo | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorAlGuardar, setErrorAlGuardar] = useState<string | null>(null);
  // Solo cuenta la ultima simulacion pedida.
  const pedido = useRef(0);

  const nuevo = centavos(String(datos.get("priceCents") ?? ""));
  const precioNuevo = typeof nuevo === "number" ? nuevo : 0;
  const vigente = decision ? clave(decision, cambios) : null;
  const listo =
    calculo?.estado === "listo" && calculo.para === vigente ? calculo.resultado : null;

  async function simular(d: AccionDePromocion, c: Cambios) {
    const para = clave(d, c);
    let promo: PromotionInput | null = null;
    if (d === "SET") {
      const leida = promocionDe(promocion, c, null);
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
      producto.id,
      conDecision(datos, d, promo, { conArchivos: false }),
    );
    if (n !== pedido.current) return;
    setCalculo(
      r.ok
        ? { para, estado: "listo", resultado: r.resultado }
        : {
            para,
            estado: "error",
            error: Object.values(r.fieldErrors ?? {})[0] ?? r.error,
            code: r.code,
          },
    );
  }

  function elegir(d: AccionDePromocion) {
    setDecision(d);
    setErrorAlGuardar(null);
    // Mantener y quitar no tienen nada que escribir: se calculan ya. Modificar
    // espera a "Previsualizar".
    if (d === "SET") {
      pedido.current++;
      setCalculo(null);
    } else {
      void simular(d, cambios);
    }
  }

  function cambiar(parcial: Partial<Cambios>) {
    setCambios((c) => ({ ...c, ...parcial }));
  }

  async function guardar() {
    if (!decision || !listo || guardando) return;
    let promo: PromotionInput | null = null;
    if (decision === "SET") {
      // La version que se simulo: si las condiciones cambiaran entre medias,
      // el backend lo rechaza (VERSION_DISTINTA) en vez de aceptar otras.
      const leida = promocionDe(promocion, cambios, listo.promotion?.conditionsVersion ?? null);
      if (typeof leida === "string") return;
      promo = leida;
    }
    setGuardando(true);
    setErrorAlGuardar(null);
    const r = await guardarProductoAction(
      businessId,
      producto.id,
      {},
      conDecision(datos, decision, promo, { conArchivos: true }),
    );
    setGuardando(false);
    if (r.guardadoAt) {
      onGuardado(r);
      return;
    }
    setErrorAlGuardar(r.error ?? Object.values(r.fieldErrors ?? {})[0] ?? "No se pudo guardar.");
    // Lo que se simulo ya no coincide con el servidor: hay que volver a calcular.
    if (r.code) setCalculo(null);
  }

  const opciones: { valor: AccionDePromocion; titulo: string; detalle: string }[] = [
    {
      valor: "KEEP",
      titulo: "Mantener la promocion",
      detalle:
        promocion.type === "PORCENTAJE"
          ? `Sigue el ${promocion.percent} %: el descuento se recalcula sobre el precio nuevo.`
          : `Sigue el descuento de ${formatCop(promocion.amountCents ?? 0)} por unidad sobre el precio nuevo.`,
    },
    {
      valor: "SET",
      titulo: "Modificar la promocion",
      detalle: "Cambia el descuento, la cantidad minima o las fechas, y mira como queda antes de guardar.",
    },
    {
      valor: "REMOVE",
      titulo: "Quitar la promocion",
      detalle:
        "Este producto deja de tenerla y se cobra el precio de lista. Los pedidos ya hechos conservan lo que se cobro.",
    },
  ];

  return (
    <Dialog
      title="Este producto tiene una promocion"
      description={`Cambiaste el precio de ${producto.title}. Decide que pasa con su promocion antes de guardar.`}
      onClose={onVolver}
      size="lg"
    >
      <div className="space-y-5">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm">
          <dt className="text-muted-foreground">Precio de lista</dt>
          <dd>
            {formatCop(producto.priceCents)} pasa a{" "}
            <strong className="font-semibold">{formatCop(precioNuevo)}</strong>
          </dd>
          <dt className="text-muted-foreground">Promocion</dt>
          <dd>
            <span className="font-medium">{promocion.name}</span>: {promocion.conditionsSummary} (
            {ESTADO_DE_PROMOCION[promocion.status]})
          </dd>
          <dt className="text-muted-foreground">Hoy, con la promocion</dt>
          <dd>{conLaPromocion(promocion)}</dd>
        </dl>

        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium">Que pasa con la promocion</legend>
          {opciones.map((o) => (
            <label
              key={o.valor}
              className="flex cursor-pointer gap-3 rounded-lg border border-border px-3 py-2.5 text-sm has-[:checked]:border-primary"
            >
              <input
                type="radio"
                name={`${id}-decision`}
                value={o.valor}
                checked={decision === o.valor}
                onChange={() => elegir(o.valor)}
                className="mt-0.5"
              />
              <span>
                <span className="block font-medium">{o.titulo}</span>
                <span className="block text-muted-foreground">{o.detalle}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {decision === "SET" && (
          <EditorDePromocion
            id={id}
            cambios={cambios}
            onCambiar={cambiar}
            onPrevisualizar={() => void simular("SET", cambios)}
            calculando={calculo?.estado === "calculando"}
          />
        )}

        <div role="status" aria-live="polite" className="text-sm">
          {decision && calculo?.para === vigente && calculo.estado === "calculando" && (
            <p className="text-muted-foreground">Calculando con las reglas de fuldu…</p>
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
              {listo.promotion?.warnings.map((w) => (
                <p key={w.code + w.phrase} className="mt-1.5 text-xs text-muted-foreground">
                  {w.message}
                </p>
              ))}
            </div>
          )}
          {decision && calculo?.para === vigente && calculo.estado === "error" && (
            <Alert variant="error">
              {calculo.code === "PROMOCION_INVALIDADA_POR_PRECIO"
                ? `Con el precio nuevo no se puede mantener. ${calculo.error} Elige modificarla o quitarla.`
                : calculo.error}
            </Alert>
          )}
          {decision === "SET" && !calculo && (
            <p className="text-muted-foreground">Escribe los cambios y pulsa Previsualizar para ver como queda.</p>
          )}
          {decision === "SET" && calculo && calculo.para !== vigente && (
            <p className="text-muted-foreground">Cambiaste la promocion: pulsa Previsualizar otra vez antes de guardar.</p>
          )}
        </div>

        {errorAlGuardar && <Alert variant="error">No se guardo: {errorAlGuardar}</Alert>}

        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <AdminButton type="button" variant="secondary" onClick={onVolver}>
            Volver al formulario
          </AdminButton>
          <AdminButton type="button" onClick={() => void guardar()} disabled={!listo} loading={guardando}>
            Guardar precio y promocion
          </AdminButton>
        </div>
      </div>
    </Dialog>
  );
}
