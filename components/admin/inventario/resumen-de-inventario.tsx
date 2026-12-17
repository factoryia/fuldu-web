"use client";

import { formatNumero } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { InventoryState } from "@/types";

/** Los filtros de stock de la tabla que abre cada cifra (los del backend). */
export type FiltroDeStock = "con-control" | "sin-control" | "agotado" | "pocas" | "disponible";

/**
 * Si un producto sin control se vende sin limite. Lo dice el backend (la misma regla que la tienda y el chat); si
 * no lo manda (un backend anterior), sale de lo mismo que usa el backend: ubicaciones, Lucia o "vender solo con
 * existencias" hacen que un producto sin cantidad quede agotado para la venta.
 */
export function sinControlSeVende(estado: InventoryState): boolean {
  if (estado.untrackedSellable != null) return estado.untrackedSellable;
  return !(estado.locationsEnabled || estado.source === "LUCIA" || estado.stockControl);
}

type Cifra = {
  clave: string;
  label: string;
  valor: number;
  hint: string;
  /** El filtro que abre; null = solo informa (no filtra). "todos" quita el filtro. */
  filtro: FiltroDeStock | "todos" | null;
  tono?: "rojo" | "ambar";
};

/**
 * Las cifras de arriba de Inventario. Las que filtran la tabla salen de la misma formula que su filtro en el
 * backend (la cuenta y la lista no pueden decir cosas distintas). Cuentan productos; "Unidades" cuenta unidades.
 *
 * "Agotados con control" son los que llevan control y estan en cero. Los sin control van aparte porque se arreglan distinto
 * (contandolos), pero en un negocio que administra su inventario tampoco se venden: se dice en su cifra.
 */
export function ResumenDeInventario({
  estado,
  activo,
  onFiltrar,
}: {
  estado: InventoryState;
  activo?: string;
  onFiltrar: (stock: FiltroDeStock | undefined) => void;
}) {
  const seVendenSinControl = sinControlSeVende(estado);
  const conUbicaciones = !!estado.locationsEnabled;
  const cifras: Cifra[] = [
    {
      clave: "productos",
      label: "Productos",
      valor: estado.products,
      hint: [
        `${formatNumero(estado.tracked)} con control de existencias`,
        (estado.kits ?? 0) > 0
          ? `${formatNumero(estado.kits!)} ${estado.kits === 1 ? "kit o combo" : "kits y combos"} con unidades calculadas`
          : null,
      ]
        .filter(Boolean)
        .join(" · "),
      filtro: "todos",
    },
  ];
  if (estado.sellable != null) {
    cifras.push({
      clave: "disponible",
      label: "Disponibles para la venta",
      valor: estado.sellable,
      hint: [
        estado.published != null
          ? `De ${formatNumero(estado.published)} publicados`
          : seVendenSinControl
            ? "Publicados, con unidades o sin control"
            : "Publicados y con unidades",
        // Con unidades, pero la venta no los confirma: sin codigo valido en Lucia (no se pueden facturar).
        (estado.notBillable ?? 0) > 0 ? `${formatNumero(estado.notBillable!)} sin codigo valido en Lucia` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      filtro: "disponible",
    });
  }
  cifras.push(
    {
      clave: "agotado",
      label: "Agotados con control",
      valor: estado.outOfStock,
      hint: "Llevan control y estan en cero",
      filtro: "agotado",
      tono: "rojo",
    },
    {
      clave: "sin-control",
      label: "Sin control de existencias",
      valor: estado.untracked,
      hint: seVendenSinControl ? "Se venden sin contar unidades" : "No se venden: se muestran agotados",
      filtro: "sin-control",
      tono: seVendenSinControl ? undefined : "rojo",
    },
    {
      clave: "pocas",
      label: "Existencias bajas",
      valor: estado.lowStock,
      hint: estado.lowStockThreshold === 0 ? "Aviso apagado" : `Hasta ${formatNumero(estado.lowStockThreshold)} unidades`,
      filtro: "pocas",
      tono: "ambar",
    },
  );
  if (estado.units != null) {
    const enLinea = estado.onlineUnits ?? estado.units;
    cifras.push({
      clave: "unidades",
      label: "Unidades en inventario",
      valor: estado.units,
      hint: [
        conUbicaciones
          ? enLinea === estado.units
            ? "En las ubicaciones activas"
            : `${formatNumero(enLinea)} para vender en linea`
          : "De los productos con control",
        // Las de los kits se arman con las de sus componentes: no son existencias aparte.
        (estado.kits ?? 0) > 0 ? "sin contar los kits" : null,
      ]
        .filter(Boolean)
        .join(" · "),
      filtro: null,
    });
  }

  return (
    <div className="mt-6">
      <div
        className={cn(
          "grid grid-cols-2 gap-3 sm:grid-cols-3",
          cifras.length >= 6 ? "xl:grid-cols-6" : "lg:grid-cols-4",
        )}
      >
        {cifras.map((c) => {
          const elegida = c.filtro === "todos" ? !activo : c.filtro != null && activo === c.filtro;
          const contenido = (
            <>
              <p className="text-xs text-muted-foreground">{c.label}</p>
              <p
                className={cn(
                  "mt-1 text-xl font-semibold tabular-nums",
                  c.valor > 0 && c.tono === "rojo" && "text-destructive",
                  c.valor > 0 && c.tono === "ambar" && "text-amber-600 dark:text-amber-400",
                )}
              >
                {formatNumero(c.valor)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{c.hint}</p>
            </>
          );
          if (c.filtro == null) {
            return (
              <div key={c.clave} className="rounded-xl border border-dashed border-border bg-background px-4 py-3">
                {contenido}
              </div>
            );
          }
          const filtro = c.filtro;
          return (
            <button
              key={c.clave}
              type="button"
              aria-pressed={elegida}
              onClick={() => onFiltrar(filtro === "todos" || elegida ? undefined : filtro)}
              className={cn(
                "rounded-xl border bg-background px-4 py-3 text-left transition-colors hover:border-foreground/30",
                elegida ? "border-foreground ring-1 ring-foreground" : "border-border",
              )}
            >
              {contenido}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {seVendenSinControl
          ? "Se vende lo publicado que tiene unidades o no lleva control de existencias."
          : "Solo se vende lo publicado que tiene unidades. Los productos sin control de existencias y los que estan en cero se muestran agotados."}
      </p>
    </div>
  );
}
