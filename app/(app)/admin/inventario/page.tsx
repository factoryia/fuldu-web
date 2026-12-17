import { unstable_rethrow } from "next/navigation";

import { getInventoryState, listProductsPage, type FiltroDeCatalogo } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { veReglasDeDespacho } from "@/lib/admin/despacho-visible";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { InventarioAdmin } from "@/components/admin/inventario-admin";
import type { InventoryState } from "@/types";

export const metadata = { title: "Inventario" };

/** Los filtros de stock que puede traer un enlace (las cifras del Inicio). */
const FILTROS = new Set(["con-control", "sin-control", "agotado", "pocas", "con-stock", "disponible"]);

/**
 * Una pagina de 24, no el catalogo: el resto lo pide la tabla. Cargar el stock
 * desde Excel es de quien administra, como importar el catalogo; registrar
 * entradas, salidas y conteos, de quien puede cambiar el inventario.
 */
export default async function InventarioPage({
  searchParams,
}: {
  searchParams: Promise<{ stock?: string }>;
}) {
  const user = await getUser();
  const businessId = user!.businessId!;
  const { stock } = await searchParams;
  const filtro: FiltroDeCatalogo = stock && FILTROS.has(stock) ? { stock } : {};
  const [inicial, acceso, estado] = await Promise.all([
    withValidSession(() => listProductsPage(businessId, filtro, { page: 0, size: 24 })),
    requirePage("GET_INVENTARIO"),
    withValidSession(() => getInventoryState(businessId)).catch((e): InventoryState | null => {
      unstable_rethrow(e);
      return null;
    }),
  ]);
  return (
    <InventarioAdmin
      businessId={businessId}
      inicial={inicial}
      estado={estado}
      filtroInicial={filtro}
      puedeEditar={can(acceso, "IMPORT_INVENTARIO")}
      puedeRegistrar={can(acceso, "PUT_INVENTARIO")}
      conDespacho={await veReglasDeDespacho(acceso, businessId)}
    />
  );
}
