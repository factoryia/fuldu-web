import { Plug } from "lucide-react";

import {
  BackendError,
  getIntegrationsSetup,
  listIntegrationTargets,
  listIntegrations,
  type BusinessIntegration,
  type IntegrationTarget,
} from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { complementoCalendario } from "@/lib/complementos";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { IntegracionFicha } from "@/components/ajustes/integracion-ficha";
import { textosDeCalendario } from "@/lib/fichas-integracion";

export const metadata = { title: "Complementos · Calendario" };

export default async function CalendarioPage({
  searchParams,
}: {
  searchParams: Promise<{ oauth?: string; motivo?: string; app?: string }>;
}) {
  const user = await getUser();
  const { oauth, motivo, app } = await searchParams;
  const complemento = complementoCalendario(app);
  const esOutlook = complemento.integracion === "microsoft_calendar";

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin negocio asignado"
            description="El calendario se conecta por empresa."
          />
        </div>
      </PageContainer>
    );
  }

  if (!can(await getAccess(), "GET_INTEGRACIONES")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin permiso para conectar el calendario"
            description="Esto escribe en el calendario del negocio, y por eso lo administra su dueno."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;

  const tipoBackend = esOutlook ? "MICROSOFT_CALENDAR" : "GOOGLE_CALENDAR";

  const [integracion, disponible] = await withValidSession(async () => {
    const [lista, setup] = await Promise.all([
      listIntegrations(businessId).catch(() => [] as BusinessIntegration[]),
      getIntegrationsSetup(businessId).catch(() => ({
        google: false,
        microsoft: false,
      })),
    ]);
    return [
      lista.find((i) => i.type === tipoBackend) ?? null,
      esOutlook ? setup.microsoft : setup.google,
    ] as const;
  });

  /*
    Los calendarios solo se piden si hay algo conectado, y un fallo aqui no
    tumba la pantalla: sin ellos se sigue viendo el estado y el boton de
    desconectar, que es justo lo que hace falta cuando el proveedor va mal.

    Pero el motivo NO se tira. Antes se hacia .catch(() => []) y la pantalla
    contaba lo mismo para dos cosas distintas: "tu cuenta no tiene
    calendarios" y "Microsoft devolvio un error". Se perdio media manana
    leyendo el primero cuando estaba pasando el segundo.
  */
  let calendarios: IntegrationTarget[] = [];
  let falloAlPedirlos: string | null = null;
  if (integracion) {
    try {
      calendarios = await listIntegrationTargets(businessId, complemento.integracion);
    } catch (e) {
      falloAlPedirlos = e instanceof BackendError ? e.message : String(e);
    }
  }

  return (
    <PageContainer>
      <IntegracionFicha
        businessId={businessId}
        tipo={complemento.integracion}
        textos={textosDeCalendario(complemento.nombre, complemento.logo,
          esOutlook ? "Microsoft" : "Google")}
        integracion={integracion}
        destinos={calendarios}
        falloAlPedirDestinos={falloAlPedirlos}
        disponible={disponible}
        aviso={
          oauth === "ok" || oauth === "error" || oauth === "cancelado"
            ? { tipo: oauth, motivo }
            : undefined
        }
      />
    </PageContainer>
  );
}
