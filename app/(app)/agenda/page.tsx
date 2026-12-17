import { CalendarDays } from "lucide-react";

import { listAppointments } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { NewAppointment } from "@/components/agenda/new-appointment";
import { AgendaView } from "@/components/agenda/agenda-view";

export const metadata = { title: "Agenda" };

export default async function AgendaPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={CalendarDays}
          title="Sin negocio asignado"
          description="La agenda pertenece a un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_AGENDA");
  const businessId = user.businessId;

  if (!(await businessHasModule(businessId, "AGENDA"))) {
    return (
      <PageContainer>
        <EmptyState
          icon={CalendarDays}
          title="Este negocio no usa agenda"
          description="Activalo en Ajustes → Perfil si agendas citas o reservas."
        />
      </PageContainer>
    );
  }

  /*
    Desde ayer y hasta dentro de un mes. Se incluye el dia de ayer a proposito:
    al abrir la agenda por la manana, lo primero que suele hacer falta es
    marcar quien no vino ayer.
  */
  const desde = new Date();
  desde.setDate(desde.getDate() - 45);
  const hasta = new Date();
  hasta.setDate(hasta.getDate() + 90);

  const citas = await withValidSession(() =>
    listAppointments(businessId, desde.toISOString(), hasta.toISOString()),
  );

  const enPie = citas.filter((c) => c.active).length;

  return (
    <PageContainer>
      <PageHeader
        title="Agenda"
        description="Las citas de tu negocio. Tus agentes tambien pueden agendarlas desde WhatsApp."
      />

      {citas.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          {enPie} {enPie === 1 ? "cita en pie" : "citas en pie"} en el periodo cargado
        </p>
      )}

      <div className="mt-4">
        <NewAppointment businessId={businessId} />
      </div>

      <div className="mt-6">
        <AgendaView appointments={citas} businessId={businessId} />
      </div>
    </PageContainer>
  );
}
