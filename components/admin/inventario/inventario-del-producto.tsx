"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { confirmar } from "@/lib/confirmar";
import { cambiarUmbralAction, dejarDeLlevarAction } from "@/lib/actions/inventario";
import { formatNumero } from "@/lib/format";
import { POCAS_UNIDADES, textoDeStock } from "@/lib/productos-ficha";
import { AdminButton } from "@/components/admin/admin-button";
import { OperacionDialog, type UbicacionDeLaOperacion } from "@/components/admin/inventario/operacion-dialog";
import { TablaDeMovimientos } from "@/components/admin/inventario/tabla-de-movimientos";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { TablaPorUbicacion } from "@/components/admin/inventario/tabla-por-ubicacion";
import type {
  ExistenciaEnUbicacion,
  FuenteDeStock,
  Product,
  ProductThreshold,
  StockMovementRow,
  TipoDeOperacion,
} from "@/types";

export interface InventarioDeLaFicha {
  /** Quien manda sobre el stock; null si no se pudo leer (no se ofrece registrar). */
  fuente: FuenteDeStock | null;
  umbral: ProductThreshold | null;
  /** El aviso de pocas del negocio: el que vale si el producto no tiene el suyo. */
  umbralDelNegocio: number;
  /** Los ultimos movimientos; null si no se pudieron leer. */
  movimientos: StockMovementRow[] | null;
  totalDeMovimientos: number;
  puedeRegistrar: boolean;
  /** Lo que hay en cada ubicacion (Fase 3); vacio si el negocio no lleva ubicaciones. */
  ubicaciones?: UbicacionDeLaOperacion[];
  /** Las mismas ubicaciones activas, con tipo y si tienen registro (para la tabla, como en Inventario). */
  existencias?: ExistenciaEnUbicacion[];
  /** Lo que dijo Lucia por sede, cuando el stock lo manda Lucia (solo lectura). */
  sedesDeLucia?: { codigo: string; cantidad: number; actualizada: string }[];
}

/**
 * La seccion Inventario de la ficha: cuanto hay, desde cuanto avisa, los
 * ultimos movimientos y, con permiso, registrar una entrada, salida o conteo.
 */
export function InventarioDelProducto({
  businessId,
  producto,
  inventario,
}: {
  businessId: string;
  producto: Product;
  inventario: InventarioDeLaFicha;
}) {
  const router = useRouter();
  const [operando, setOperando] = useState<TipoDeOperacion | null>(null);
  const [umbral, setUmbral] = useState(inventario.umbral?.own == null ? "" : String(inventario.umbral.own));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const delNegocio = inventario.fuente === "MEZZI";
  const registra = inventario.puedeRegistrar && delNegocio;
  const efectivo = inventario.umbral?.effective ?? POCAS_UNIDADES;
  const sinControl = producto.stockQuantity == null;
  const ubicaciones = inventario.ubicaciones ?? [];
  const cambioElUmbral = umbral.trim() !== (inventario.umbral?.own == null ? "" : String(inventario.umbral.own));
  const umbralValido = umbral.trim() === "" || /^\d{1,7}$/.test(umbral.trim());

  async function guardarUmbral() {
    if (!umbralValido) return;
    setGuardando(true);
    setError(null);
    const r = await cambiarUmbralAction(businessId, producto.id, umbral.trim() === "" ? null : Number(umbral));
    setGuardando(false);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    setAviso("Aviso guardado.");
    router.refresh();
  }

  async function dejarDeLlevar() {
    // Que pasa con un producto sin control depende del negocio (PoliticaDeExistencias): si vende solo con
    // existencias queda agotado; si no, se vende sin contar unidades. No se afirma ninguna de las dos aqui.
    if (
      !(await confirmar({
        titulo: `¿Dejar de llevar el stock de "${producto.title}"?`,
        detalle:
          "Quedará sin control de existencias: si tu negocio vende solo con existencias, se mostrará agotado.",
        accion: "Dejar de llevarlo",
        peligro: true,
      }))
    )
      return;
    const r = await dejarDeLlevarAction(businessId, producto.id);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-6 max-w-3xl space-y-6">
      {operando && (
        <OperacionDialog
          businessId={businessId}
          producto={producto}
          tipoInicial={operando}
          ubicaciones={ubicaciones.length > 0 ? ubicaciones : undefined}
          onClose={() => setOperando(null)}
          onCambio={() => router.refresh()}
        />
      )}

      {inventario.fuente === "LUCIA" && (
        <Alert variant="info" title="El stock lo actualiza Lucia">
          Registra entradas, salidas y conteos en Lucia: aqui se reemplaza con cada aviso.
        </Alert>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-muted-foreground">Stock{ubicaciones.length > 0 ? " para vender en linea" : ""}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {textoDeStock(producto.stockQuantity, producto.unitShort ?? "und", producto.unit ?? "UNIDAD", efectivo)}
          </p>
        </div>
        {registra && (
          <div className="flex flex-wrap gap-2">
            {sinControl ? (
              <AdminButton onClick={() => setOperando("CONTEO")}>Empezar a llevar el stock</AdminButton>
            ) : (
              <>
                <AdminButton onClick={() => setOperando("ENTRADA")}>Entrada</AdminButton>
                <AdminButton variant="secondary" onClick={() => setOperando("SALIDA")}>
                  Salida
                </AdminButton>
                <AdminButton variant="secondary" onClick={() => setOperando("CONTEO")}>
                  Conteo
                </AdminButton>
              </>
            )}
          </div>
        )}
      </div>

      {(inventario.sedesDeLucia?.length ?? 0) > 0 && (
        <div>
          <p className="mb-2 text-sm font-medium">Por sede, segun Lucia</p>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {inventario.sedesDeLucia!.map((s) => (
              <li key={s.codigo} className="flex items-center justify-between px-4 py-2 text-sm">
                <span className="font-mono text-xs">{s.codigo}</span>
                <span className="font-medium tabular-nums">{formatNumero(s.cantidad)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(inventario.existencias?.length ?? 0) > 0 ? (
        <div>
          <p className="mb-2 text-sm font-medium">Por ubicacion</p>
          <TablaPorUbicacion
            titulo={producto.title}
            filas={inventario.existencias!}
            total={
              sinControl && inventario.existencias!.every((u) => u.registrada === false)
                ? null
                : inventario.existencias!.reduce((s, u) => s + u.cantidad, 0)
            }
          />
        </div>
      ) : (
        ubicaciones.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium">Por ubicacion</p>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {ubicaciones.map((u) => (
                <li key={u.id} className="flex items-center justify-between px-4 py-2 text-sm">
                  <span>{u.name}</span>
                  <span className="font-medium tabular-nums">{formatNumero(u.cantidad)}</span>
                </li>
              ))}
            </ul>
          </div>
        )
      )}

      {!sinControl && (
        <div className="rounded-xl border border-border px-4 py-3">
          <label htmlFor="umbral-producto" className="text-sm font-medium">
            Avisar cuando queden
          </label>
          <p className="text-xs text-muted-foreground">
            En blanco usa el aviso del negocio ({formatNumero(inventario.umbralDelNegocio)} unidades). 0 lo apaga
            para este producto.
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Input
              id="umbral-producto"
              type="number"
              min={0}
              step={1}
              className="w-28"
              value={umbral}
              disabled={!registra}
              placeholder={String(inventario.umbralDelNegocio)}
              onChange={(e) => {
                setUmbral(e.target.value);
                setAviso(null);
              }}
            />
            {registra && (
              <AdminButton
                variant="secondary"
                size="sm"
                onClick={guardarUmbral}
                disabled={!cambioElUmbral || !umbralValido}
                loading={guardando}
              >
                Guardar aviso
              </AdminButton>
            )}
            {aviso && <span className="text-xs text-muted-foreground">{aviso}</span>}
          </div>
        </div>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-medium">Ultimos movimientos</p>
          {inventario.totalDeMovimientos > 0 && (
            <Link
              href={`/admin/inventario/movimientos?producto=${producto.id}`}
              className="text-sm text-primary hover:underline"
            >
              Ver todo el historial ({formatNumero(inventario.totalDeMovimientos)})
            </Link>
          )}
        </div>
        {inventario.movimientos == null ? (
          <p className="text-sm text-muted-foreground">No se pudo leer el historial.</p>
        ) : inventario.movimientos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavia no hay movimientos de este producto.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border">
            <TablaDeMovimientos
              movimientos={inventario.movimientos}
              conProducto={false}
              conUbicacion={inventario.movimientos.some((m) => m.locationId)}
            />
          </div>
        )}
      </div>

      {registra && !sinControl && ubicaciones.length === 0 && (
        <button type="button" onClick={dejarDeLlevar} className="text-xs text-muted-foreground hover:underline">
          Dejar de llevar el stock de este producto
        </button>
      )}
    </div>
  );
}
