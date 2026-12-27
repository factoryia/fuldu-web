"use client";

import { useState, useTransition } from "react";

import { guardarInsumoDelMaestroAction } from "@/lib/actions/abastecimiento";
import { soloCantidad } from "@/lib/pedido-de-abastecimiento";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { InsumoDelMaestro } from "@/types";

/**
 * Los productos de proveedor directo sin conversion, uno por renglon y con un
 * solo dato por llenar. En la tabla del maestro ese dato queda en la ultima
 * columna, fuera de la pantalla.
 */
export function ConversionesPendientes({
  businessId,
  insumos,
  puedeEditar,
  alGuardar,
}: {
  businessId: string;
  insumos: InsumoDelMaestro[];
  puedeEditar: boolean;
  alGuardar: (i: InsumoDelMaestro) => void;
}) {
  if (insumos.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
        No queda ningún producto por completar con esa búsqueda.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Escribe cuántas unidades del POS trae una de la factura. Si 1 paquete trae 20 porciones,
        escribe 20. Si la factura y el POS usan la misma unidad, escribe 1.
      </p>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {insumos.map((i) => (
          <Pendiente
            key={i.id}
            businessId={businessId}
            insumo={i}
            puedeEditar={puedeEditar}
            alGuardar={alGuardar}
          />
        ))}
      </ul>
    </div>
  );
}

function Pendiente({
  businessId,
  insumo,
  puedeEditar,
  alGuardar,
}: {
  businessId: string;
  insumo: InsumoDelMaestro;
  puedeEditar: boolean;
  alGuardar: (i: InsumoDelMaestro) => void;
}) {
  const [trae, setTrae] = useState("");
  const [guardando, start] = useTransition();
  const compra = insumo.unidadCompra ?? insumo.unidadBodega;

  function guardar() {
    const factor = Number(trae.trim().replace(",", "."));
    if (!Number.isFinite(factor) || factor <= 0) {
      toast.error("Escribe un número mayor que 0.");
      return;
    }
    start(async () => {
      const r = await guardarInsumoDelMaestroAction(businessId, { ...insumo, factor });
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      toast.success(`${insumo.nombre} quedó listo para recibir.`);
      alGuardar(r.datos);
    });
  }

  return (
    <li>
      <form
        className="flex flex-col gap-2 px-4 py-3 text-sm sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          guardar();
        }}
      >
        <span className="min-w-0 flex-1 font-medium">{insumo.nombre}</span>
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">
            1 {compra ? compra.toLowerCase() : "unidad"} de la factura =
          </span>
          <Input
            aria-label={`Cuánto trae ${insumo.nombre}`}
            inputMode="decimal"
            className="w-20 text-right tabular-nums"
            value={trae}
            disabled={!puedeEditar || guardando}
            onChange={(e) => setTrae(soloCantidad(e.target.value))}
          />
          <span className="sm:w-28">{insumo.unidad?.toLowerCase() ?? "en el POS"}</span>
          {puedeEditar && (
            <Button
              type="submit"
              size="sm"
              variant="outline"
              disabled={!trae.trim()}
              loading={guardando}
              aria-label={`Guardar ${insumo.nombre}`}
            >
              Guardar
            </Button>
          )}
        </span>
      </form>
    </li>
  );
}
