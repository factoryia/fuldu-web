import { BackendError, getBusiness, listOrders } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { resolverEnlaceTienda } from "@/lib/tienda-publica";
import { PedidosAdmin } from "@/components/admin/pedidos-admin";
import { PlantillasDeAvisos } from "@/components/admin/plantillas-de-avisos";
import type { Order, OrderStatus } from "@/types";

export const metadata = { title: "Pedidos" };

const ESTADOS: readonly OrderStatus[] = ["PENDING", "PAID", "FULFILLED", "CANCELLED"];

export default async function PedidosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; estado?: string | string[]; faltantes?: string | string[] }>;
}) {
  const access = await requirePage("GET_PEDIDOS");
  const consulta = await searchParams;
  const q = (Array.isArray(consulta.q) ? consulta.q[0] : consulta.q) ?? "";
  // Solo un estado conocido: un valor cualquiera en la URL deja la lista sin filtro.
  const pedido = Array.isArray(consulta.estado) ? consulta.estado[0] : consulta.estado;
  const estado = ESTADOS.find((e) => e === pedido) ?? "";
  // ?faltantes=1: solo los pedidos que deben unidades por falta de stock.
  const soloFaltantes = (Array.isArray(consulta.faltantes) ? consulta.faltantes[0] : consulta.faltantes) === "1";
  const user = await getUser();
  const businessId = user!.businessId!;

  let tiendaUrl: string | null = null;
  try {
    const slug = (await getBusiness(businessId)).slug;
    tiendaUrl = await resolverEnlaceTienda(businessId, slug);
  } catch {
    /* sin slug */
  }

  let pedidos: Order[] = [];
  let error: string | null = null;
  try {
    pedidos = await withValidSession(() => listOrders(businessId));
  } catch (e) {
    error =
      e instanceof BackendError && e.status !== 404
        ? "No se pudieron cargar los pedidos. Intenta de nuevo en un momento."
        : null;
  }

  return (
    <PedidosAdmin
      businessId={businessId}
      pedidos={pedidos}
      tiendaUrl={tiendaUrl}
      error={error}
      busquedaInicial={q}
      estadoInicial={estado}
      soloFaltantesInicial={soloFaltantes}
      puede={{
        cambiarEstado: can(access, "STATUS_PEDIDOS"),
        modificar: can(access, "PUT_PEDIDOS"),
        mandarALucia: can(access, "POST_FACTURACION_TIENDA"),
        crear: can(access, "POST_PEDIDOS"),
        validarPagos: can(access, "CONFIRM_PAGO_PEDIDOS"),
      }}
      alFinal={
        // La plantilla de cada aviso del pedido fuera de las 24 horas (bloque 01 de pagos).
        can(access, "GET_CONFIG_TIENDA") ? (
          <div className="mt-6">
            <PlantillasDeAvisos businessId={businessId} puedeEditar={can(access, "PUT_CONFIG_TIENDA")} />
          </div>
        ) : null
      }
    />
  );
}
