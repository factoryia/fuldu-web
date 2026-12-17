import "server-only";

import { getInventoryMovements, getInventoryState, getProductStockByLocation, getProductThreshold } from "@/lib/api";
import { opcional } from "@/lib/consulta-opcional";
import { POCAS_UNIDADES } from "@/lib/productos-ficha";
import type { InventarioDeLaFicha } from "@/components/admin/inventario/inventario-del-producto";

/** Cuantos movimientos se ven en la ficha; el resto, en Inventario > Movimientos. */
const EN_LA_FICHA = 10;

/**
 * Lo que la ficha de un producto muestra de su inventario. Cada consulta
 * puede fallar sola: la ficha se ve igual y la seccion dice lo que no cargo.
 */
export async function cargarInventarioDeLaFicha(
  businessId: string,
  productId: string,
  puedeRegistrar: boolean,
): Promise<InventarioDeLaFicha> {
  const [estado, umbral, movimientos, porUbicacion] = await Promise.all([
    opcional(() => getInventoryState(businessId)),
    opcional(() => getProductThreshold(businessId, productId)),
    opcional(() => getInventoryMovements(businessId, { productId, page: 0, size: EN_LA_FICHA })),
    opcional(() => getProductStockByLocation(businessId, productId)),
  ]);
  return {
    // Sin poder leer la fuente no se ofrece registrar: podria ser de Lucia.
    fuente: estado?.source ?? null,
    umbral,
    umbralDelNegocio: estado?.lowStockThreshold ?? POCAS_UNIDADES,
    movimientos: movimientos?.items ?? null,
    totalDeMovimientos: movimientos?.total ?? 0,
    puedeRegistrar: puedeRegistrar && estado != null,
    // Con ubicaciones: las activas, con lo que hay en cada una (Fase 3).
    ubicaciones: (porUbicacion?.ubicaciones ?? [])
      .filter((u) => u.activa)
      .map((u) => ({ id: u.ubicacionId, name: u.ubicacion, cantidad: u.cantidad })),
    // Las mismas, con tipo y si tienen registro: la tabla por ubicacion del panel de Inventario.
    existencias: (porUbicacion?.ubicaciones ?? []).filter((u) => u.activa),
    sedesDeLucia: porUbicacion?.sedesDeLucia ?? [],
  };
}
