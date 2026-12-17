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
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { IntegracionFicha } from "@/components/ajustes/integracion-ficha";
import { TEXTOS_DRIVE } from "@/lib/fichas-integracion";

export const metadata = { title: "Complementos · Google Drive" };

export default async function DrivePage({
  searchParams,
}: {
  searchParams: Promise<{ oauth?: string; motivo?: string }>;
}) {
  const user = await getUser();
  const { oauth, motivo } = await searchParams;

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin negocio asignado"
            description="Drive se conecta por empresa."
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
            title="Sin permiso para conectar Drive"
            description="Esto decide con que contesta el agente, y por eso lo administra el dueno."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;

  const [integracion, disponible] = await withValidSession(async () => {
    const [lista, setup] = await Promise.all([
      listIntegrations(businessId).catch(() => [] as BusinessIntegration[]),
      getIntegrationsSetup(businessId).catch(() => ({
        google: false,
        microsoft: false,
      })),
    ]);
    return [
      lista.find((i) => i.type === "GOOGLE_DRIVE") ?? null,
      setup.google,
    ] as const;
  });

  /*
    Un fallo pidiendo las carpetas no tumba la pantalla: sin ellas se sigue
    viendo el estado y el boton de desconectar, que es justo lo que hace falta
    cuando Google va mal. Pero el motivo NO se tira: "no tienes carpetas" y
    "Google devolvio un error" no son lo mismo y no se arreglan igual.
  */
  let carpetas: IntegrationTarget[] = [];
  let falloAlPedirlas: string | null = null;
  if (integracion) {
    try {
      carpetas = await listIntegrationTargets(businessId, "google_drive");
    } catch (e) {
      falloAlPedirlas = e instanceof BackendError ? e.message : String(e);
    }
  }

  return (
    <PageContainer>
      <IntegracionFicha
        businessId={businessId}
        tipo="google_drive"
        textos={TEXTOS_DRIVE}
        integracion={integracion}
        destinos={carpetas}
        falloAlPedirDestinos={falloAlPedirlas}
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
