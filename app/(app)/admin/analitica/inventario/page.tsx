import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { InventarioDeLaTienda } from "@/components/admin/inventario-de-la-tienda";
import { PeriodNav, periodoDe } from "@/components/analitica/period-nav";
import { SeccionesDeAnalitica, seccionesDeLaTienda } from "@/components/analitica/secciones";
import { getInventoryAnalytics, getStockMovements } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { MOTIVOS_DE_STOCK } from "@/lib/analitica";
import { opcional } from "@/lib/consulta-opcional";
import { getUser } from "@/lib/session";

export const metadata = { title: "Analitica de inventario" };

const BASE = "/admin/analitica/inventario";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AnaliticaDeInventarioPage({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string; producto?: string; motivo?: string; page?: string }>;
}) {
  const access = await requirePage("GET_INVENTARIO");
  const user = await getUser();
  const businessId = user!.businessId!;
  const q = await searchParams;
  const dias = periodoDe(q.dias);
  // Solo valores conocidos llegan al backend.
  const producto = q.producto && UUID.test(q.producto) ? q.producto : null;
  const motivo = MOTIVOS_DE_STOCK.some((m) => m.motivo === q.motivo) ? (q.motivo as string) : null;
  const pagina = Math.max(0, Number.parseInt(q.page ?? "0", 10) || 0);

  const [datos, movimientos] = await Promise.all([
    opcional(() => getInventoryAnalytics(businessId, { days: dias, productId: producto })),
    opcional(() =>
      getStockMovements(businessId, { days: dias, productId: producto, reason: motivo, page: pagina, size: 25 }),
    ),
  ]);

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Analitica"
        description="Como entra y sale el stock de tu tienda, con cada movimiento registrado."
        toolbar={<PeriodNav actual={dias} base={BASE} filtros={{ producto, motivo }} />}
      />
      <div className="mt-6">
        <SeccionesDeAnalitica secciones={seccionesDeLaTienda(access)} actual={BASE} dias={dias} />
      </div>
      <InventarioDeLaTienda
        datos={datos}
        movimientos={movimientos}
        dias={dias}
        producto={producto}
        motivo={motivo}
        base={BASE}
      />
    </AdminScroll>
  );
}
