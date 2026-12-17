import { PartyPopper } from "lucide-react";

import { BackendError, getEventos, listReservations } from "@/lib/api";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { EventosPanel } from "@/components/eventos/eventos-panel";
import type { Evento, Reservation } from "@/types";

export const metadata = { title: "Eventos" };

/**
 * Lo que el negocio organiza y el agente cuenta.
 *
 * Si Reservas esta encendido, cada evento trae sus reservas ligadas para la
 * vista operativa (contadores + listado).
 */
export default async function EventosPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={PartyPopper}
          title="Sin negocio asignado"
          description="Los eventos son de un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  const access = await requirePage("GET_EVENTOS");

  if (!(await businessHasModule(user.businessId, "EVENTS"))) {
    return (
      <PageContainer>
        <EmptyState
          icon={PartyPopper}
          title="Este negocio no usa eventos"
          description="Activalo en Ajustes → Perfil si organizas talleres, conciertos o ferias."
        />
      </PageContainer>
    );
  }

  let eventos: Evento[] | null = null;
  let motivo: string | null = null;
  try {
    eventos = await withValidSession(() => getEventos(user.businessId!));
  } catch (e) {
    motivo = e instanceof BackendError ? e.message : String(e);
  }

  // Las reservas son de otra pantalla, con datos de cada cliente: solo se
  // piden si quien mira tambien puede ver Reservas (el backend las niega igual).
  const reservasPorEvento: Record<string, Reservation[]> = {};
  if (
    eventos &&
    can(access, "GET_RESERVAS") &&
    (await businessHasModule(user.businessId, "RESERVATIONS"))
  ) {
    try {
      const desde = new Date();
      desde.setDate(desde.getDate() - 30);
      const hasta = new Date();
      hasta.setDate(hasta.getDate() + 120);
      const todas = await withValidSession(() =>
        listReservations(user.businessId!, desde.toISOString(), hasta.toISOString()),
      );
      for (const r of todas) {
        if (!r.eventId) continue;
        (reservasPorEvento[r.eventId] ??= []).push(r);
      }
    } catch {
      // Sin reservas la ficha del evento sigue sirviendo.
    }
  }

  return (
    <PageContainer>
      {eventos ? (
        <EventosPanel
          businessId={user.businessId}
          eventos={eventos}
          reservasPorEvento={reservasPorEvento}
        />
      ) : (
        <Alert variant="error">{motivo ?? "No se pudieron cargar los eventos."}</Alert>
      )}
    </PageContainer>
  );
}
