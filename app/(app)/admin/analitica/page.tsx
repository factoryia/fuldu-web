import { redirect } from "next/navigation";

import { getCommerceAnalytics, getCommerceProducts, getMetrics, getSalesDaily } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { opcional } from "@/lib/consulta-opcional";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { AnaliticaAdmin } from "@/components/admin/analitica-admin";
import { ComercioDeLaTienda } from "@/components/admin/comercio-de-la-tienda";
import { PeriodNav, periodoDe, urlDeAnalitica } from "@/components/analitica/period-nav";
import { SeccionesDeAnalitica, seccionesDeLaTienda } from "@/components/analitica/secciones";

export const metadata = { title: "Analitica" };

const BASE = "/admin/analitica";

export default async function AnaliticaPage({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string; page?: string }>;
}) {
  const q = await searchParams;
  const dias = periodoDe(q.dias);
  // El menu de la Tienda lleva aqui a todos: quien ve el inventario pero no
  // las ventas va a su pestana en vez de a "sin acceso".
  const acceso = await getAccess();
  if (!can(acceso, "GET_VENTAS") && can(acceso, "GET_INVENTARIO")) {
    redirect(urlDeAnalitica("/admin/analitica/inventario", dias));
  }
  const access = await requirePage("GET_VENTAS");
  const user = await getUser();
  const businessId = user!.businessId!;
  const pagina = Math.max(0, Number.parseInt(q.page ?? "0", 10) || 0);

  // La atencion de la bandeja pide GET_ANALITICA: quien solo tiene ventas no
  // la pide (antes la pagina entera se caia con el 403) y no la ve.
  const puedeVerBandeja = can(access, "GET_ANALITICA");

  // Cada parte por su lado: si una falla, su seccion lo dice y el resto se ve.
  const [metrics, ventas, comercio, productos] = await Promise.all([
    puedeVerBandeja ? opcional(() => getMetrics(businessId, dias)) : Promise.resolve(null),
    // Las ventas se calculan en el servidor, con los dias de Colombia y la
    // misma definicion que Finanzas.
    opcional(() => getSalesDaily(businessId, dias)),
    opcional(() => getCommerceAnalytics(businessId, { days: dias })),
    opcional(() => getCommerceProducts(businessId, { days: dias, page: pagina, size: 25 })),
  ]);

  return (
    <AnaliticaAdmin
      metrics={metrics}
      days={dias}
      ventas={ventas}
      puedeVerBandeja={puedeVerBandeja}
      toolbar={<PeriodNav actual={dias} base={BASE} />}
      secciones={
        <SeccionesDeAnalitica secciones={seccionesDeLaTienda(access)} actual={BASE} dias={dias} />
      }
      comercial={<ComercioDeLaTienda datos={comercio} productos={productos} base={BASE} />}
    />
  );
}
