import type { InsumoDelMaestro } from "@/types";

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * Cuantas unidades del POS trae una de la factura (REC-07), igual que
 * `InsumoDelMaestro.factorDeRecepcion()` en el servidor. Null: no se sabe, y la
 * recepcion no deja terminar una factura con ese insumo.
 */
export function conversionDeRecepcion(
  i: Pick<InsumoDelMaestro, "unidad" | "unidadCompra" | "compraEnBodega" | "factor">,
): number | null {
  if (i.compraEnBodega === false) return 1;
  if (i.unidadCompra && i.unidad && normalizar(i.unidadCompra) === normalizar(i.unidad)) return 1;
  return i.factor ?? null;
}

/** Los que llegan directo del proveedor a la sede: los que se reciben con la factura. */
export const llegaDelProveedor = (i: Pick<InsumoDelMaestro, "origen" | "habilitado">) =>
  i.habilitado && i.origen === "PROVEEDOR";
