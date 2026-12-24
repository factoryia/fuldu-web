"use client";

import { useRef, useState } from "react";

import { registrarOperacionAction } from "@/lib/actions/inventario";
import {
  CAUSAS_DE_ENTRADA,
  CAUSAS_DE_SALIDA,
  NOMBRE_DE_OPERACION,
  nuevaLlave,
  resultadoEsperado,
} from "@/lib/inventario-de-la-tienda";
import { formatNumero } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { InventoryOperationResult, TipoDeOperacion } from "@/types";

export interface ProductoDeLaOperacion {
  id: string;
  title: string;
  /** Lo que hay ahora; null = no lleva control de stock. */
  stockQuantity: number | null;
  unitShort?: string | null;
}

/** Una ubicacion donde se puede registrar (Fase 3); sin ubicaciones, el stock general. */
export interface UbicacionDeLaOperacion {
  id: string;
  name: string;
  /** Lo que hay de este producto ahi. */
  cantidad: number;
}

const AYUDA: Record<TipoDeOperacion, string> = {
  ENTRADA: "Suma unidades a lo que haya. Si entre medio se vende algo, la venta tambien cuenta.",
  SALIDA: "Resta unidades que ya no se venden: merma, dano, retiro.",
  CONTEO: "Deja la cantidad que contaste. Si el stock cambio mientras contabas, se te avisa y no se guarda.",
};

/**
 * Registrar una entrada, salida o conteo de un producto.
 *
 * Antes de confirmar se ve lo que hay y lo que va a quedar. La llave de la
 * operacion se crea al abrir el formulario y se reenvia igual en cada intento:
 * un doble clic o un reintento no suman dos veces.
 */
export function OperacionDialog({
  businessId,
  producto,
  tipoInicial = "ENTRADA",
  ubicaciones,
  ubicacionInicial,
  onClose,
  onCambio,
}: {
  businessId: string;
  producto: ProductoDeLaOperacion;
  tipoInicial?: TipoDeOperacion;
  /** Con ubicaciones (Fase 3): donde se registra. Sin ellas, el stock general. */
  ubicaciones?: UbicacionDeLaOperacion[];
  ubicacionInicial?: string;
  onClose: () => void;
  /** Se llama cuando el stock cambio (la operacion quedo, o otra persona lo movio entre medio). */
  onCambio?: (r: InventoryOperationResult | null) => void;
}) {
  const sinControl = producto.stockQuantity == null;
  const tipos: TipoDeOperacion[] = sinControl ? ["CONTEO"] : ["ENTRADA", "SALIDA", "CONTEO"];
  const [tipo, setTipo] = useState<TipoDeOperacion>(sinControl ? "CONTEO" : tipoInicial);
  const [cantidad, setCantidad] = useState("");
  const [causa, setCausa] = useState("");
  const [nota, setNota] = useState("");
  const [ubicacion, setUbicacion] = useState(ubicacionInicial ?? ubicaciones?.[0]?.id ?? "");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const llave = useRef(nuevaLlave());

  const conUbicaciones = !!ubicaciones && ubicaciones.length > 0;
  const elegida = conUbicaciones ? ubicaciones.find((u) => u.id === ubicacion) : undefined;
  // Con ubicaciones se mueve la de esa ubicacion; sin ellas, el stock general.
  const actual = conUbicaciones ? (sinControl ? null : (elegida?.cantidad ?? 0)) : producto.stockQuantity;
  const numero = cantidad.trim() === "" ? null : Number(cantidad);
  const esperado = resultadoEsperado(tipo, actual, numero);
  const causas = tipo === "ENTRADA" ? CAUSAS_DE_ENTRADA : tipo === "SALIDA" ? CAUSAS_DE_SALIDA : [];
  const unidad = producto.unitShort && producto.unitShort !== "und" ? ` ${producto.unitShort}` : "";
  const listo = numero != null && esperado.error == null && esperado.despues != null && !enviando;

  function cambiarTipo(t: TipoDeOperacion) {
    setTipo(t);
    setCausa("");
    setError(null);
  }

  async function confirmar() {
    if (!listo || numero == null) return;
    setEnviando(true);
    setError(null);
    const r = await registrarOperacionAction(
      businessId,
      {
        type: tipo,
        productId: producto.id,
        quantity: numero,
        cause: causa || null,
        note: nota.trim() || null,
        // En un conteo, lo que se tenia en pantalla: si ya no es lo que hay, no se guarda.
        seenStock: tipo === "CONTEO" ? actual : null,
        locationId: conUbicaciones ? ubicacion : null,
      },
      llave.current,
    );
    setEnviando(false);
    if (r.ok) {
      onCambio?.(r.valor);
      onClose();
      return;
    }
    setError(r.message);
    // El stock se movio entre medio: que la pantalla lo vuelva a leer.
    if (r.code === "STOCK_CAMBIADO" || r.code === "STOCK_INSUFICIENTE") onCambio?.(null);
    // Nada quedo registrado: un intento con otros datos lleva otra llave.
    if (r.code !== "CONFLICTO_CONCURRENTE") llave.current = nuevaLlave();
  }

  return (
    <Dialog
      title={sinControl ? "Empezar a llevar el stock" : "Registrar movimiento"}
      description={producto.title}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <AdminButton variant="secondary" onClick={onClose} disabled={enviando}>
            Cancelar
          </AdminButton>
          <AdminButton onClick={confirmar} disabled={!listo} loading={enviando}>
            {sinControl ? "Guardar conteo" : `Registrar ${NOMBRE_DE_OPERACION[tipo].toLowerCase()}`}
          </AdminButton>
        </div>
      }
    >
      <div className="space-y-4">
        {tipos.length > 1 && (
          <div role="radiogroup" aria-label="Tipo de movimiento" className="inline-flex rounded-full border border-border p-0.5">
            {tipos.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tipo === t}
                onClick={() => cambiarTipo(t)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  tipo === t ? "bg-primary-solid text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {NOMBRE_DE_OPERACION[t]}
              </button>
            ))}
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          {sinControl
            ? "Este producto todavia no lleva control de stock. Cuenta lo que hay: desde ahora las ventas lo descuentan."
            : AYUDA[tipo]}
        </p>

        {conUbicaciones && (
          <Field label="Ubicacion" htmlFor="op-ubicacion">
            <SelectNative id="op-ubicacion" value={ubicacion} onChange={(e) => setUbicacion(e.target.value)}>
              {ubicaciones.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({formatNumero(u.cantidad)})
                </option>
              ))}
            </SelectNative>
          </Field>
        )}

        <Field label={tipo === "CONTEO" ? "Cantidad contada" : "Cantidad"} htmlFor="op-cantidad" error={esperado.error ?? undefined}>
          <Input
            id="op-cantidad"
            type="number"
            inputMode="numeric"
            min={tipo === "CONTEO" ? 0 : 1}
            step={1}
            value={cantidad}
            onChange={(e) => setCantidad(e.target.value)}
            autoFocus
          />
        </Field>

        {causas.length > 0 && (
          <Field label="Motivo" htmlFor="op-causa" hint="Opcional">
            <SelectNative id="op-causa" value={causa} onChange={(e) => setCausa(e.target.value)}>
              <option value="">Sin especificar</option>
              {causas.map((c) => (
                <option key={c.causa} value={c.causa}>
                  {c.nombre}
                </option>
              ))}
            </SelectNative>
          </Field>
        )}

        <Field label="Observaciones" htmlFor="op-nota" hint="Opcional: factura, proveedor, quien conto">
          <Input id="op-nota" value={nota} maxLength={500} onChange={(e) => setNota(e.target.value)} />
        </Field>

        <div className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm" aria-live="polite">
          <div>
            <p className="text-xs text-muted-foreground">Hay ahora</p>
            <p className="mt-0.5 font-semibold tabular-nums" data-testid="stock-actual">
              {actual == null ? "Sin control" : `${formatNumero(actual)}${unidad}`}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Quedaria</p>
            <p className="mt-0.5 font-semibold tabular-nums" data-testid="stock-esperado">
              {esperado.despues == null ? "—" : `${formatNumero(esperado.despues)}${unidad}`}
            </p>
          </div>
        </div>

        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </Dialog>
  );
}
