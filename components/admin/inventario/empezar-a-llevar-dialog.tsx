"use client";

import { useRef, useState } from "react";

import { empezarALlevarAction } from "@/lib/actions/inventario";
import { nuevaLlave } from "@/lib/inventario-de-la-tienda";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Product } from "@/types";

/**
 * Empezar a llevar el stock de varios productos a la vez: lo contado de cada
 * uno es su primer conteo. Los que quedan en blanco siguen sin control (nada
 * se activa solo). Es una sola operacion, con una llave: repetirla no cuenta
 * dos veces.
 */
export function EmpezarALlevarDialog({
  businessId,
  productos,
  onClose,
  onHecho,
}: {
  businessId: string;
  /** Los productos sin control de la pagina que se ve. */
  productos: Product[];
  onClose: () => void;
  onHecho: (cuantos: number) => void;
}) {
  const [cantidades, setCantidades] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const llave = useRef(nuevaLlave());

  const items = productos
    .map((p) => ({ productId: p.id, valor: (cantidades[p.id] ?? "").trim() }))
    .filter((i) => i.valor !== "");
  const invalidos = items.filter((i) => !/^\d{1,7}$/.test(i.valor));

  async function guardar() {
    if (items.length === 0 || invalidos.length > 0) return;
    setEnviando(true);
    setError(null);
    const r = await empezarALlevarAction(
      businessId,
      items.map((i) => ({ productId: i.productId, quantity: Number(i.valor) })),
      null,
      llave.current,
    );
    setEnviando(false);
    if (!r.ok) {
      setError(r.message);
      if (r.code !== "CONFLICTO_CONCURRENTE") llave.current = nuevaLlave();
      return;
    }
    onHecho(r.valor.length);
    onClose();
  }

  return (
    <Dialog
      title="Empezar a llevar el stock"
      description="Escribe cuanto hay de cada producto. Los que dejes en blanco siguen sin control de stock."
      size="lg"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            {items.length === 1 ? "1 producto" : `${items.length} productos`}
          </span>
          <div className="flex gap-2">
            <AdminButton variant="secondary" onClick={onClose} disabled={enviando}>
              Cancelar
            </AdminButton>
            <AdminButton onClick={guardar} disabled={items.length === 0 || invalidos.length > 0} loading={enviando}>
              Guardar conteos
            </AdminButton>
          </div>
        </div>
      }
    >
      <ul className="divide-y divide-border">
        {productos.map((p) => {
          const valor = cantidades[p.id] ?? "";
          const malo = valor.trim() !== "" && !/^\d{1,7}$/.test(valor.trim());
          return (
            <li key={p.id} className="flex items-center justify-between gap-4 py-2">
              <label htmlFor={`conteo-${p.id}`} className="min-w-0 text-sm">
                <span className="block truncate font-medium">{p.title}</span>
                <span className="font-mono text-xs text-muted-foreground">{p.sku}</span>
              </label>
              <Input
                id={`conteo-${p.id}`}
                type="number"
                min={0}
                step={1}
                className="w-28"
                aria-invalid={malo}
                value={valor}
                onChange={(e) => setCantidades((c) => ({ ...c, [p.id]: e.target.value }))}
              />
            </li>
          );
        })}
      </ul>
      {invalidos.length > 0 && (
        <p className="mt-2 text-xs text-destructive">Las cantidades van en unidades enteras, de 0 en adelante.</p>
      )}
      {error && (
        <Alert variant="error" className="mt-3">
          {error}
        </Alert>
      )}
    </Dialog>
  );
}
