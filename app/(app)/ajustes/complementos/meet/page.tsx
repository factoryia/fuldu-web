import { Plug } from "lucide-react";

import { listIntegrations } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { MeetFicha } from "@/components/ajustes/meet-ficha";

export const metadata = { title: "Complementos · Google Meet" };

export default async function MeetPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin negocio asignado"
            description="Los complementos se activan por empresa."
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
            title="Sin permiso"
            description="Los complementos los administra el dueno del negocio."
          />
        </div>
      </PageContainer>
    );
  }

  const integraciones = await withValidSession(() =>
    listIntegrations(user.businessId!),
  ).catch(() => []);

  const activo = integraciones.some((i) => i.type === "GOOGLE_MEET");

  // Dos estados distintos, no uno.
  //
  // Conectado y listo NO son lo mismo: se puede tener Google Calendar
  // autorizado y no haber elegido todavia en cual de los calendarios se crean
  // las citas. Tratarlos igual hacia que la pantalla dijera "primero necesitas
  // Google Calendar" a alguien que lo tenia conectado y a la vista, con su
  // correo debajo. Culpar a lo que no es cuesta mas que no decir nada.
  const calendario = integraciones.find((i) => i.type === "GOOGLE_CALENDAR");
  const conectado = Boolean(calendario);
  const listo = Boolean(calendario?.ready);

  return (
    <PageContainer>
      <MeetFicha
        businessId={user.businessId}
        activo={activo}
        calendarioConectado={conectado}
        calendarioListo={listo}
        calendarioEmail={calendario?.accountEmail ?? null}
        calendarioNombre={calendario?.targetName ?? null}
      />
    </PageContainer>
  );
}
