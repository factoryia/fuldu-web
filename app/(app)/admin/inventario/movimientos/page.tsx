import Link from "next/link";

import { getInventoryMovements } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { MOTIVOS_DE_STOCK } from "@/lib/analitica";
import { opcional } from "@/lib/consulta-opcional";
import { getUser } from "@/lib/session";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { NavegacionDeInventario } from "@/components/admin/inventario/navegacion";
import { veReglasDeDespacho } from "@/lib/admin/despacho-visible";
import { TablaDeMovimientos } from "@/components/admin/inventario/tabla-de-movimientos";
import { Alert } from "@/components/ui/alert";
import { UrlPagination } from "@/components/ui/url-pagination";

export const metadata = { title: "Movimientos de inventario" };

const BASE = "/admin/inventario/movimientos";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Todo el historial de movimientos de stock, sin limite de fechas: lo que
 * entro, salio, se conto o se vendio, con quien y por que. Se filtra por
 * producto (desde la tabla o la ficha), por ubicacion y por motivo.
 */
export default async function MovimientosDeInventarioPage({
  searchParams,
}: {
  searchParams: Promise<{ producto?: string; ubicacion?: string; motivo?: string; page?: string }>;
}) {
  const acceso = await requirePage("GET_INVENTARIO");
  const user = await getUser();
  const businessId = user!.businessId!;
  const q = await searchParams;
  // Solo valores conocidos llegan al backend.
  const producto = q.producto && UUID.test(q.producto) ? q.producto : null;
  const ubicacion = q.ubicacion && UUID.test(q.ubicacion) ? q.ubicacion : null;
  const motivo = MOTIVOS_DE_STOCK.some((m) => m.motivo === q.motivo) ? (q.motivo as string) : null;
  const pagina = Math.max(0, Number.parseInt(q.page ?? "0", 10) || 0);

  const movimientos = await opcional(() =>
    getInventoryMovements(businessId, { productId: producto, locationId: ubicacion, reason: motivo, page: pagina, size: 25 }),
  );
  const nombreDelProducto = producto ? movimientos?.items.find((m) => m.product)?.product : null;
  const conUbicacion = !!movimientos?.items.some((m) => m.locationId);

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Inventario"
        description={
          producto
            ? `Todo lo que paso con ${nombreDelProducto ?? "este producto"}, del mas reciente al mas antiguo.`
            : "Entradas, salidas, conteos y ventas de todo el catalogo, del mas reciente al mas antiguo."
        }
      />
      <NavegacionDeInventario actual="/admin/inventario/movimientos" conDespacho={await veReglasDeDespacho(acceso, businessId)} />

      <form method="get" action={BASE} className="mt-6 flex flex-wrap items-end gap-3">
        {producto && <input type="hidden" name="producto" value={producto} />}
        {ubicacion && <input type="hidden" name="ubicacion" value={ubicacion} />}
        <label className="text-sm">
          <span className="mb-1 block text-xs text-muted-foreground">Motivo</span>
          <select name="motivo" defaultValue={motivo ?? ""} className="admin-control h-10 min-w-48 pr-8">
            <option value="">Todos</option>
            {MOTIVOS_DE_STOCK.map((m) => (
              <option key={m.motivo} value={m.motivo}>
                {m.nombre}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="inline-flex h-10 items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-accent"
        >
          Filtrar
        </button>
        {(producto || ubicacion || motivo) && (
          <Link href={BASE} className="h-10 content-center text-sm text-muted-foreground hover:underline">
            Ver todo
          </Link>
        )}
      </form>

      <div className="mt-6 overflow-hidden rounded-xl border border-border bg-background">
        {movimientos == null ? (
          <Alert variant="error" className="m-4">
            No se pudo leer el historial. Recarga la pagina.
          </Alert>
        ) : movimientos.total === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            Todavia no hay movimientos con este filtro.
          </p>
        ) : (
          <>
            <TablaDeMovimientos movimientos={movimientos.items} conProducto={!producto} conUbicacion={conUbicacion} />
            <div className="px-4 pb-4 pt-3">
              <UrlPagination page={movimientos.page} size={movimientos.size} total={movimientos.total} basePath={BASE} />
            </div>
          </>
        )}
      </div>
    </AdminScroll>
  );
}
