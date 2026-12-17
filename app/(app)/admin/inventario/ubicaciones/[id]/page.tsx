import Link from "next/link";
import { notFound } from "next/navigation";

import { BackendError, getInventoryMovements, getProductsInLocation, getStockLocations } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { opcional } from "@/lib/consulta-opcional";
import { formatNumero } from "@/lib/format";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { NOMBRE_DE_TIPO } from "@/lib/inventario-de-la-tienda";
import { TablaDeMovimientos } from "@/components/admin/inventario/tabla-de-movimientos";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { UrlPagination } from "@/components/ui/url-pagination";

export const metadata = { title: "Ubicacion de inventario" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Lo que hay en una ubicacion, producto por producto, y sus ultimos movimientos. */
export default async function UbicacionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requirePage("GET_UBICACIONES", "GET_INVENTARIO");
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const user = await getUser();
  const businessId = user!.businessId!;
  const q = await searchParams;
  const pagina = Math.max(0, Number.parseInt(q.page ?? "0", 10) || 0);
  const base = `/admin/inventario/ubicaciones/${id}`;

  const ubicaciones = await withValidSession(() => getStockLocations(businessId));
  const ubicacion = ubicaciones.lista.find((u) => u.id === id);
  if (!ubicacion) notFound();
  const [productos, movimientos] = await Promise.all([
    withValidSession(() => getProductsInLocation(businessId, id, { q: q.q, page: pagina, size: 25 })).catch((e) => {
      if (e instanceof BackendError && e.status === 404) notFound();
      throw e;
    }),
    opcional(() => getInventoryMovements(businessId, { locationId: id, page: 0, size: 10 })),
  ]);

  return (
    <AdminScroll>
      <AdminPageHeader
        title={ubicacion.nombre}
        description={`${NOMBRE_DE_TIPO[ubicacion.tipo]}${ubicacion.principal ? " · principal" : ""}${
          ubicacion.vendeEnLinea ? " · vende en linea" : " · no vende en linea"
        }${ubicacion.activa ? "" : " · desactivada"} · ${formatNumero(ubicacion.unidades)} unidades en ${formatNumero(
          ubicacion.productos,
        )} productos`}
        actions={
          <Link href="/admin/inventario/ubicaciones" className="text-sm font-medium text-primary hover:underline">
            Volver a Ubicaciones
          </Link>
        }
      />

      <form method="get" action={base} className="mt-6 flex gap-2">
        <input
          name="q"
          defaultValue={q.q ?? ""}
          placeholder="Buscar producto"
          aria-label="Buscar producto"
          className="admin-control h-10 w-full max-w-xs"
        />
        <button type="submit" className="h-10 rounded-full border border-border px-4 text-sm font-medium hover:bg-accent">
          Buscar
        </button>
      </form>

      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-background">
        {productos.total === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">No hay existencias registradas aqui.</p>
        ) : (
          <>
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Producto</TableHeaderCell>
                  <TableHeaderCell>SKU</TableHeaderCell>
                  <TableHeaderCell className="text-right">Aqui</TableHeaderCell>
                  <TableHeaderCell className="text-right">Vendible en linea</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {productos.elementos.map((p) => (
                  <TableRow key={p.productId}>
                    <TableCell>
                      <Link href={`/admin/productos/${p.productId}`} className="font-medium hover:underline">
                        {p.titulo}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{p.sku}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatNumero(p.cantidad)}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {p.vendible == null ? "—" : formatNumero(p.vendible)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="px-4 pb-4 pt-3">
              <UrlPagination page={productos.pagina} size={productos.tamano} total={productos.total} basePath={base} />
            </div>
          </>
        )}
      </div>

      <div className="mt-8">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Ultimos movimientos</h2>
          <Link href={`/admin/inventario/movimientos?ubicacion=${id}`} className="text-sm text-primary hover:underline">
            Ver todo el historial
          </Link>
        </div>
        {movimientos && movimientos.items.length > 0 ? (
          <div className="overflow-hidden rounded-xl border border-border bg-background">
            <TablaDeMovimientos movimientos={movimientos.items} />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Todavia no hay movimientos en esta ubicacion.</p>
        )}
      </div>
    </AdminScroll>
  );
}
