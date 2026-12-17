"use client";

import { EditorDePromocion } from "@/components/admin/editor-de-promocion";
import { Alert } from "@/components/ui/alert";
import { formatCop } from "@/lib/format";
import { claveDe, pideResolver, type DecisionLocal } from "@/lib/importacion-con-revision";
import { ESTADO_DE_PROMOCION } from "@/lib/promocion-ante-precio";
import { conLaPromocion, type Cambios } from "@/lib/promocion-editable";
import type { AccionDePromocion, FilaDeImportacion, Product } from "@/types";

/** "Talla: M · Color: Negro", para distinguir la variante exacta de su grupo. */
function variante(f: FilaDeImportacion): string {
  return f.attributes.map((a) => `${a.name}: ${a.value}`).join(" · ");
}

function vigencia(p: NonNullable<Product["promotion"]>): string {
  if (!p.startsOn && !p.endsOn) return "sin fechas";
  return `${p.startsOn ? `del ${p.startsOn}` : "desde ya"} ${p.endsOn ? `al ${p.endsOn}` : "sin fecha final"}`;
}

/**
 * Que tiene que ver la promocion con lo que paga un cliente: si es general y
 * esta vigente, ese precio ya es con ella y no se repite la cifra; si pide
 * una cantidad minima, o no se esta aplicando, se dice aparte.
 */
function conQuePromocion(p: Product["promotion"]): string {
  if (!p) return ", sin promocion";
  if (p.general && p.status === "VIGENTE") return ` con la promocion ${p.name}`;
  return `; ${p.name} (${ESTADO_DE_PROMOCION[p.status]}): ${conLaPromocion(p)}`;
}

/** Con el precio nuevo, como lo calculo el servidor (antes de confirmar). */
function conElPrecioNuevo(p: Product | null): string {
  if (!p) return "—";
  const paga = p.effectivePriceCents == null ? "—" : formatCop(p.effectivePriceCents);
  if (!p.promotion) return `${paga}, sin promocion`;
  return `${paga}; la promocion quedaria ${ESTADO_DE_PROMOCION[p.promotion.status]}`;
}

/**
 * Una fila del CSV que cambia el precio de un producto con promocion (F6):
 * los dos precios, la promocion de ESE producto -no la de las otras variantes
 * de su grupo-, lo que calcula el servidor y la decision.
 */
export function FilaParaDecidir({
  fila,
  decision,
  onAplicar,
  onResolver,
  onCambiar,
  onPrevisualizar,
}: {
  fila: FilaDeImportacion;
  decision: DecisionLocal;
  onAplicar: (aplicar: boolean) => void;
  onResolver: (accion: AccionDePromocion) => void;
  onCambiar: (parcial: Partial<Cambios>) => void;
  onPrevisualizar: () => void;
}) {
  const id = `fila-${fila.row}`;
  const promo = fila.current?.promotion ?? null;
  const conflicto = pideResolver(fila);
  const calculo = decision.calculo?.para === claveDe(decision) ? decision.calculo : null;

  return (
    <section
      aria-label={`Fila ${fila.row}: ${fila.title ?? fila.sku ?? ""}`}
      className="space-y-3 rounded-lg border border-border px-4 py-3"
    >
      <header>
        <p className="font-medium">{fila.title}</p>
        <p className="text-xs text-muted-foreground">
          Fila {fila.row} · {fila.sku}
          {variante(fila) && ` · ${variante(fila)}`}
          {fila.itemGroupId && ` · variante de ${fila.itemGroupId}`}
        </p>
      </header>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground">Precio actual</dt>
        <dd>{fila.current ? formatCop(fila.current.priceCents) : "—"}</dd>
        <dt className="text-muted-foreground">Precio del archivo</dt>
        <dd className="font-medium">{fila.proposed ? formatCop(fila.proposed.priceCents) : "—"}</dd>
        {promo && (
          <>
            <dt className="text-muted-foreground">Promocion</dt>
            <dd>
              <span className="font-medium">{promo.name}</span>: {promo.conditionsSummary}, {vigencia(promo)} (
              {ESTADO_DE_PROMOCION[promo.status]})
            </dd>
            <dt className="text-muted-foreground">Hoy un cliente paga</dt>
            <dd>
              {fila.current?.effectivePriceCents == null ? "—" : formatCop(fila.current.effectivePriceCents)}
              {conQuePromocion(promo)}
            </dd>
          </>
        )}
        <dt className="text-muted-foreground">Con el precio nuevo</dt>
        <dd>
          {conElPrecioNuevo(fila.proposed)}
          <span className="text-xs text-muted-foreground"> · calculo previo</span>
        </dd>
      </dl>

      {fila.message && (
        <p className={conflicto ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{fila.message}</p>
      )}

      <fieldset className="space-y-1.5">
        <legend className="mb-1 text-sm font-medium">Que hacer con esta fila</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name={`${id}-aplicar`}
            checked={decision.aplicar === true}
            onChange={() => onAplicar(true)}
          />
          Aplicar el precio nuevo
          {!conflicto && <span className="text-muted-foreground">(la promocion sigue)</span>}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name={`${id}-aplicar`}
            checked={decision.aplicar === false}
            onChange={() => onAplicar(false)}
          />
          Rechazar y conservar el precio actual
        </label>
      </fieldset>

      {decision.aplicar === true && conflicto && (
        <fieldset className="space-y-2 rounded-lg bg-muted/30 px-3 py-3">
          <legend className="text-sm font-medium">La promocion no puede seguir asi: resuelvela</legend>
          <p className="text-xs text-muted-foreground">Mantenerla no es posible con este precio.</p>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name={`${id}-promocion`}
              checked={decision.promocion === "SET"}
              onChange={() => onResolver("SET")}
            />
            Modificar la promocion
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name={`${id}-promocion`}
              checked={decision.promocion === "REMOVE"}
              onChange={() => onResolver("REMOVE")}
            />
            Quitar la promocion (los pedidos ya hechos conservan lo que se cobro)
          </label>

          {decision.promocion === "SET" && (
            <EditorDePromocion
              id={id}
              cambios={decision.cambios}
              onCambiar={onCambiar}
              onPrevisualizar={onPrevisualizar}
              calculando={calculo?.estado === "calculando"}
            />
          )}

          <div role="status" aria-live="polite" className="text-sm">
            {calculo?.estado === "calculando" && (
              <p className="text-muted-foreground">Calculando con las reglas de mezzi…</p>
            )}
            {calculo?.estado === "listo" && calculo.fila.status === "ACTUALIZADA" && (
              <p>
                Asi quedaria (todavia no se ha guardado): un cliente pagaria{" "}
                <strong>
                  {calculo.fila.proposed?.effectivePriceCents == null
                    ? "—"
                    : formatCop(calculo.fila.proposed.effectivePriceCents)}
                </strong>
                {conQuePromocion(calculo.fila.proposed?.promotion ?? null)}.
              </p>
            )}
            {calculo?.estado === "listo" && calculo.fila.status !== "ACTUALIZADA" && (
              <Alert variant="error">{calculo.fila.message}</Alert>
            )}
            {calculo?.estado === "error" && <Alert variant="error">{calculo.error}</Alert>}
            {decision.promocion === "SET" && !calculo && (
              <p className="text-muted-foreground">Escribe los cambios y pulsa Previsualizar.</p>
            )}
          </div>
        </fieldset>
      )}
    </section>
  );
}
