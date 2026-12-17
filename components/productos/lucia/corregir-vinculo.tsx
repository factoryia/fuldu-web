"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import {
  revisarTrasladoConciliacionLuciaAction,
  trasladarConciliacionLuciaAction,
} from "@/lib/actions/catalogo-lucia";
import { nuevaClave, type RevisionDeTraslado } from "@/lib/conciliacion-lucia";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InsigniaDeCoincidencia,
  InsigniaDeEstado,
  LoQueDiceLaRevision,
  Motivo,
  RazonesDelCandidato,
} from "@/components/productos/lucia/revision-de-conciliacion";

/**
 * Corregir un vinculo: pasar el id de Lucia de un producto equivocado al
 * correcto (por su SKU). Primero la vista previa del backend (mismas
 * validaciones que vincular: empresa, identidad, variantes, registros
 * historicos, que el destino no tenga otro vinculo); confirmar manda su huella
 * y una clave, con el motivo. Mover el vinculo NO mueve inventario: las
 * unidades del producto de origen se quedan donde estan.
 *
 * Si lo unico que frena son los nombres (IDENTIDAD o VARIANTE), la persona que
 * reviso los dos productos puede decir que son el mismo articulo: la vista
 * previa se repite con esa confirmacion y los nombres solo avisan (The Body
 * Shop, 24 nov 2026: "Shampoo Especializado Para Rizos Y Ondas" frente a
 * "SHAMPOO RIZOS Y ONDAS"). Queda en el historial.
 */
const SOLO_NOMBRES = new Set(["IDENTIDAD", "VARIANTE"]);

export function CorregirVinculo({
  businessId,
  empresa,
  luciaId,
  onHecho,
  onCerrar,
}: {
  businessId: string;
  empresa: string;
  luciaId: number;
  onHecho: (mensaje: string) => void;
  onCerrar: () => void;
}) {
  const [sku, setSku] = useState("");
  const [revision, setRevision] = useState<{ datos: RevisionDeTraslado; clave: string } | null>(null);
  const [motivo, setMotivo] = useState("");
  const [mismoArticulo, setMismoArticulo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revisando, startRevision] = useTransition();
  const [confirmando, startConfirmacion] = useTransition();
  const trabajando = revisando || confirmando;

  function revisar(confirmado = false) {
    startRevision(async () => {
      setError(null);
      setRevision(null);
      setMismoArticulo(confirmado);
      const r = await revisarTrasladoConciliacionLuciaAction(businessId, empresa, luciaId, { sku }, confirmado);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setRevision({ datos: r.valor, clave: nuevaClave() });
    });
  }

  function confirmar() {
    if (!revision?.datos.destino) return;
    const { datos, clave } = revision;
    const destino = datos.destino!;
    startConfirmacion(async () => {
      setError(null);
      const r = await trasladarConciliacionLuciaAction(businessId, empresa, luciaId, {
        destino: destino.id,
        huella: datos.huella,
        motivo,
        clave,
        mismoArticulo,
      });
      if (!r.ok) {
        // Bloqueada o cambio desde la vista previa: nada cambio. Hay que volver a revisar.
        setError(r.message);
        setRevision(null);
        return;
      }
      onHecho(
        r.valor.escritura === "YA_HECHA"
          ? "Esa correccion ya estaba hecha: no se repitio."
          : `El id ${luciaId} de Lucia quedo en "${destino.titulo}". El inventario no se movio.`,
      );
    });
  }

  const datos = revision?.datos;
  const sePuede = datos ? datos.bloqueos.length === 0 && datos.destino !== null : false;
  const soloNombres =
    !!datos && datos.destino !== null && datos.bloqueos.length > 0 && datos.bloqueos.every((b) => SOLO_NOMBRES.has(b.codigo));

  return (
    <div className="space-y-3 rounded-md border border-border bg-muted/40 p-3 text-sm">
      <p className="text-xs text-muted-foreground">
        Pasa el id {luciaId} de Lucia (empresa {empresa}) al producto correcto. No mueve unidades de inventario.
      </p>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          revisar();
        }}
      >
        <label className="space-y-1 text-xs">
          <span className="font-medium">SKU del producto correcto</span>
          <Input value={sku} maxLength={100} onChange={(e) => setSku(e.target.value)} className="h-9 w-56" />
        </label>
        <Button size="sm" type="submit" disabled={trabajando || !sku.trim()}>
          {revisando ? "Revisando..." : "Revisar"}
        </Button>
        <Button size="sm" variant="ghost" type="button" onClick={onCerrar} disabled={trabajando}>
          Cerrar
        </Button>
      </form>
      {error && <Alert variant="error">{error}</Alert>}
      {datos && (
        <div className="space-y-2">
          <div className="grid gap-2 text-xs sm:grid-cols-2">
            <div>
              <p className="font-medium">Hoy esta en</p>
              {datos.origen ? (
                <p>
                  <Link href={`/admin/productos/${datos.origen.id}`} target="_blank" className="underline">
                    {datos.origen.titulo}
                  </Link>{" "}
                  <span className="font-mono text-muted-foreground">SKU {datos.origen.sku}</span>
                </p>
              ) : (
                <p className="text-muted-foreground">Ningun producto (se borro en mezzi)</p>
              )}
            </div>
            <div>
              <p className="font-medium">Pasaria a</p>
              {datos.destino ? (
                <p>
                  <Link href={`/admin/productos/${datos.destino.id}`} target="_blank" className="underline">
                    {datos.destino.titulo}
                  </Link>{" "}
                  <span className="font-mono text-muted-foreground">SKU {datos.destino.sku}</span>
                </p>
              ) : (
                <p className="text-muted-foreground">Ningun producto con ese SKU</p>
              )}
            </div>
          </div>
          {datos.evaluacion && (
            <div className="space-y-1">
              <InsigniaDeCoincidencia coincidencia={datos.evaluacion.coincidencia} />
              <RazonesDelCandidato evaluacion={datos.evaluacion} />
            </div>
          )}
          {(datos.estadoAntes || datos.estadoDespues) && (
            <p className="flex flex-wrap items-center gap-1 text-xs">
              Identificacion del producto correcto: <InsigniaDeEstado estado={datos.estadoAntes} prefijo="hoy" />
              <InsigniaDeEstado estado={datos.estadoDespues} prefijo="despues" />
            </p>
          )}
          <LoQueDiceLaRevision bloqueos={datos.bloqueos} avisos={datos.avisos} intacto={datos.intacto} />
          {soloNombres && (
            <label className="flex items-start gap-2 text-xs">
              <input
                type="checkbox"
                className="mt-0.5 size-4 shrink-0 rounded border-input accent-[var(--primary)]"
                disabled={trabajando}
                onChange={(e) => {
                  if (e.target.checked) revisar(true);
                }}
              />
              <span>
                Revise los dos: es el mismo articulo aunque el nombre sea distinto (no es otro tono, talla ni
                presentacion). Queda en el historial.
              </span>
            </label>
          )}
          {sePuede && (
            <>
              <Motivo valor={motivo} onChange={setMotivo} obligatorio etiqueta="Por que se corrige" disabled={trabajando} />
              <Button size="sm" onClick={confirmar} disabled={trabajando || !motivo.trim()}>
                {confirmando ? "Corrigiendo..." : "Corregir vinculo"}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
