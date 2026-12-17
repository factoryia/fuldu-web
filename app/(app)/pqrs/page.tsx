import { ClipboardList } from "lucide-react";

import { getPqrsMetrics, listPqrsCases, listPqrsModules } from "@/lib/api";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { IndicadoresPqrs } from "@/components/pqrs/indicadores-pqrs";
import { NewPqrs } from "@/components/pqrs/new-pqrs";
import { PqrsView } from "@/components/pqrs/pqrs-view";
import { ModuleManager } from "@/components/pqrs/module-manager";

export const metadata = { title: "PQRS" };

export default async function PqrsPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={ClipboardList}
          title="Sin negocio asignado"
          description="Las PQRS pertenecen a un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_PQRS");

  const businessId = user.businessId;

  if (!(await businessHasModule(businessId, "PQRS"))) {
    return (
      <PageContainer>
        <EmptyState
          icon={ClipboardList}
          title="Este negocio no usa PQRS"
          description="Activalo en Ajustes → Perfil si atiendes quejas o reclamos."
        />
      </PageContainer>
    );
  }

  /*
    Los casos y las areas se piden a la vez: la lista necesita las dos cosas
    para pintarse -el nombre del area sale del catalogo- y encadenarlas haria
    esperar dos viajes seguidos para dibujar una sola pantalla.
  */
  const [casos, modulos, indicadores] = await withValidSession(() =>
    Promise.all([
      listPqrsCases(businessId),
      listPqrsModules(businessId),
      // Los indicadores cuentan TODOS los casos en el servidor; si fallan, la
      // lista sigue sirviendo y el panel lo dice.
      getPqrsMetrics(businessId).catch(() => null),
    ]),
  );

  const abiertos = casos.filter((c) => c.open).length;

  return (
    <PageContainer>
      <PageHeader
        title="PQRS"
        description="Peticiones, quejas, reclamos, sugerencias y felicitaciones. Tus agentes tambien las registran desde WhatsApp."
      />

      {casos.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          {abiertos} {abiertos === 1 ? "caso pendiente" : "casos pendientes"} de {casos.length}
        </p>
      )}

      <div className="mt-4">
        <IndicadoresPqrs indicadores={indicadores} areas={modulos} />
      </div>

      <div className="mt-4">
        <NewPqrs businessId={businessId} modules={modulos} />
      </div>

      <div id="casos" className="mt-6 scroll-mt-4">
        <PqrsView cases={casos} businessId={businessId} />
      </div>

      {/*
        El catalogo va al final y no en Ajustes: se toca justo cuando alguien
        mira la lista y ve un caso mal clasificado, y mandarlo a otra pantalla
        para arreglarlo es como se acaba no arreglandolo nunca.
      */}
      <div className="mt-10">
        <ModuleManager businessId={businessId} modules={modulos} />
      </div>
    </PageContainer>
  );
}
