import { getUser } from "@/lib/session";
import { cargarKitDelProducto, cargarProducto } from "@/lib/admin/cargar-producto";
import { cargarInventarioDeLaFicha } from "@/lib/admin/cargar-inventario";
import { ProductoDetalleAdmin } from "@/components/admin/producto-detalle-admin";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: `Producto ${id.slice(0, 8)}` };
}

export default async function ProductoDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  const { id } = await params;
  const businessId = user!.businessId!;

  const [producto, acceso, kit] = await Promise.all([
    cargarProducto(businessId, id),
    requirePage("GET_PRODUCTOS"),
    cargarKitDelProducto(businessId, id),
  ]);
  // La seccion de inventario solo con permiso de verlo; sin el, la ficha de siempre.
  const inventario = can(acceso, "GET_INVENTARIO")
    ? await cargarInventarioDeLaFicha(businessId, id, can(acceso, "PUT_INVENTARIO"))
    : null;

  return (
    <ProductoDetalleAdmin
      businessId={businessId}
      producto={producto}
      puedeEditar={can(acceso, "PUT_PRODUCTOS")}
      inventario={inventario}
      kit={kit}
    />
  );
}
