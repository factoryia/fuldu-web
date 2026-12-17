"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";

import {
  eleccionInicial,
  faltaDecidir,
  otraPromocion,
  resultadoEsperado,
  type Eleccion,
  type PromotionReview,
  type ReviewRow,
} from "@/lib/admin/promociones";
import { formatCop, formatNumero } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";

/**
 * La revision antes de guardar (Tienda > Promociones): cuantos productos
 * reciben la promocion, cuales ya tienen otra y que se hace con ellos.
 *
 * - A: dejar fuera los que tienen otra promocion que se cruza (las suyas no se tocan).
 * - B: reemplazar esas promociones, viendo cuales; la propia se apaga, de otra promocion el producto sale.
 * - C: las que no se cruzan (otras fechas u otros clientes) conviven; se pueden dejar fuera si se prefiere.
 *
 * Nada se guarda desde aqui: confirma y quien abrio el dialogo guarda. Si es
 * activa y sus condiciones no estan aceptadas, pide aceptarlas.
 */
export function RevisionDePromocion({
  revision,
  activa,
  pideAceptar,
  aviso,
  guardando,
  onConfirmar,
  onCerrar,
}: {
  revision: PromotionReview;
  /** Si quedaria encendida: con cruces obliga a decidir. */
  activa: boolean;
  /** Si hay que aceptar las condiciones de esta version para activarla. */
  pideAceptar: boolean;
  /** Por que se muestra otra vez (algo cambio desde la anterior). */
  aviso?: string | null;
  guardando: boolean;
  onConfirmar: (eleccion: Eleccion, acepto: boolean) => void;
  onCerrar: () => void;
}) {
  const [eleccion, setEleccion] = useState<Eleccion>(eleccionInicial);
  const [acepto, setAcepto] = useState(false);

  const c = revision.counts;
  const cruzadas = revision.rows.filter((f) => f.kind === "CONFLICT");
  const compatibles = revision.rows.filter((f) => f.kind === "COMPATIBLE");
  const noAplicables = revision.rows.filter((f) => f.kind === "NOT_APPLICABLE");
  const noAplicablesNuevos = noAplicables.filter((f) => f.isNew);
  const resultado = resultadoEsperado(revision, eleccion);
  const bloqueado = faltaDecidir(revision, eleccion) || (pideAceptar && !acepto);

  return (
    <Dialog
      title="Revisa antes de guardar"
      description={`${formatNumero(c.total)} ${c.total === 1 ? "producto" : "productos"} en la promocion.`}
      size="lg"
      onClose={onCerrar}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            Se aplicara a {formatNumero(resultado.conPromocion)} {resultado.conPromocion === 1 ? "producto" : "productos"}
            {resultado.fuera > 0 ? `; ${formatNumero(resultado.fuera)} quedan fuera` : ""}
            {resultado.reemplazos > 0
              ? `; ${formatNumero(resultado.reemplazos)} ${resultado.reemplazos === 1 ? "promocion se reemplaza" : "promociones se reemplazan"}`
              : ""}
            .
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onCerrar} disabled={guardando}>
              Volver
            </Button>
            <Button onClick={() => onConfirmar(eleccion, acepto)} disabled={bloqueado} loading={guardando}>
              Confirmar y guardar
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5 text-sm">
        {aviso && <Alert variant="warning">{aviso}</Alert>}

        <ul className="grid gap-2 sm:grid-cols-2">
          <Conteo icono="ok" texto="Sin otra promocion" valor={c.free} />
          <Conteo icono="info" texto="Con otra que no se cruza (conviven)" valor={c.compatible} />
          <Conteo icono="alerta" texto="Con otra activa que se cruza" valor={c.conflicting} />
          <Conteo icono="alerta" texto="Donde hoy no se puede aplicar" valor={c.notApplicable} />
        </ul>

        {cruzadas.length > 0 && (
          <section className="space-y-3">
            <h3 className="font-medium">
              {formatNumero(cruzadas.length)} {cruzadas.length === 1 ? "producto ya tiene" : "productos ya tienen"} una
              promocion para las mismas fechas y clientes
            </h3>
            <p className="text-muted-foreground">
              Mezzi nunca suma dos descuentos ni elige uno por su cuenta.
              {activa ? " Elige que hacer:" : " Como la guardas desactivada, puedes decidirlo al activarla."}
            </p>
            <ListaDeProductos filas={cruzadas} soloCruces />
            {activa && (
              <fieldset className="space-y-2">
                <legend className="sr-only">Que hacer con los productos que ya tienen promocion</legend>
                <Opcion
                  nombre="conflictos"
                  marcada={eleccion.conflictos === "EXCLUDE"}
                  onElegir={() => setEleccion((e) => ({ ...e, conflictos: "EXCLUDE" }))}
                  titulo="A. Dejarlos fuera"
                  detalle="Sus promociones actuales no se tocan. La nueva se aplica solo a los demas productos."
                />
                <Opcion
                  nombre="conflictos"
                  marcada={eleccion.conflictos === "REPLACE"}
                  onElegir={() => setEleccion((e) => ({ ...e, conflictos: "REPLACE" }))}
                  titulo="B. Reemplazar sus promociones"
                  detalle={`Se desactiva la promocion propia del producto o el producto sale de la otra promocion (${formatNumero(revision.replacements.length)} en total, las de la lista). La nueva queda en todos.`}
                />
              </fieldset>
            )}
          </section>
        )}

        {compatibles.length > 0 && (
          <section className="space-y-2">
            <h3 className="font-medium">C. Promociones que pueden convivir</h3>
            <p className="text-muted-foreground">
              {formatNumero(compatibles.length)} {compatibles.length === 1 ? "producto tiene" : "productos tienen"} otra
              promocion en otras fechas o para otros clientes: en cada compra aplica solo una, sin ambiguedad.
            </p>
            <ListaDeProductos filas={compatibles} />
            <label className="flex items-start gap-2">
              <Checkbox
                checked={eleccion.excluirCompatibles}
                onChange={() => setEleccion((e) => ({ ...e, excluirCompatibles: !e.excluirCompatibles }))}
              />
              <span>Prefiero dejarlos fuera de esta promocion</span>
            </label>
          </section>
        )}

        {noAplicables.length > 0 && (
          <section className="space-y-2">
            <h3 className="font-medium">Donde hoy no se puede aplicar</h3>
            <ListaDeProductos filas={noAplicables} />
            {noAplicablesNuevos.length > 0 && (
              <label className="flex items-start gap-2">
                <Checkbox
                  checked={eleccion.excluirNoAplicables}
                  onChange={() => setEleccion((e) => ({ ...e, excluirNoAplicables: !e.excluirNoAplicables }))}
                />
                <span>
                  Dejar fuera {noAplicablesNuevos.length === 1 ? "este producto" : `estos ${formatNumero(noAplicablesNuevos.length)} productos`}.
                  Si los dejas, la promocion no se les aplica mientras sigan asi (por ejemplo, con precio de oferta).
                </span>
              </label>
            )}
          </section>
        )}

        {revision.warnings.length > 0 && (
          <Alert variant="warning" title="Revisa el texto">
            <ul className="list-disc space-y-1 pl-4">
              {revision.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </Alert>
        )}

        {pideAceptar && (
          <label className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3">
            <Checkbox checked={acepto} onChange={() => setAcepto((v) => !v)} />
            <span>
              Acepto que esta promocion se aplica a toda compra de los clientes elegidos que cumpla estas condiciones,
              y que su nombre y descripcion no agregan otras.
            </span>
          </label>
        )}
      </div>
    </Dialog>
  );
}

function Conteo({ icono, texto, valor }: { icono: "ok" | "info" | "alerta"; texto: string; valor: number }) {
  const Icono = icono === "ok" ? CheckCircle2 : icono === "info" ? Info : AlertTriangle;
  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
      <span className="flex items-center gap-2 text-muted-foreground">
        <Icono className="size-4 shrink-0" aria-hidden />
        {texto}
      </span>
      <span className="font-semibold tabular-nums">{formatNumero(valor)}</span>
    </li>
  );
}

function Opcion({
  nombre,
  marcada,
  onElegir,
  titulo,
  detalle,
}: {
  nombre: string;
  marcada: boolean;
  onElegir: () => void;
  titulo: string;
  detalle: string;
}) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${marcada ? "border-primary bg-primary/5" : "border-border"}`}
    >
      <input type="radio" name={nombre} checked={marcada} onChange={onElegir} className="mt-1" />
      <span>
        <span className="block font-medium">{titulo}</span>
        <span className="text-muted-foreground">{detalle}</span>
      </span>
    </label>
  );
}

/** Hasta 8 productos con sus otras promociones; el resto se cuenta. */
function ListaDeProductos({ filas, soloCruces = false }: { filas: ReviewRow[]; soloCruces?: boolean }) {
  const visibles = filas.slice(0, 8);
  return (
    <ul className="divide-y divide-border rounded-xl border border-border">
      {visibles.map((f) => (
        <li key={f.productId} className="space-y-0.5 px-3 py-2">
          <p className="font-medium">
            {f.title} <span className="text-xs font-normal text-muted-foreground">{f.sku}</span>
            <span className="ml-2 text-xs font-normal text-muted-foreground">{formatCop(f.priceCents)}</span>
          </p>
          {f.reason && <p className="text-xs text-muted-foreground">{f.reason}</p>}
          {f.others
            .filter((o) => !soloCruces || o.overlaps)
            .map((o) => (
              <p key={o.id} className="text-xs text-muted-foreground">
                {o.overlaps ? "Se cruza con " : "Convive con "}
                {otraPromocion(o)}
              </p>
            ))}
        </li>
      ))}
      {filas.length > visibles.length && (
        <li className="px-3 py-2 text-xs text-muted-foreground">
          y {formatNumero(filas.length - visibles.length)} mas
        </li>
      )}
    </ul>
  );
}
