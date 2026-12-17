import { UtensilsCrossed } from "lucide-react";

import {
  BackendError,
  type FormularioDeReservas,
  getEventos,
  getFormularioDeReservas,
  getHorario,
  getReglasDeReserva,
  getReservationConfirmation,
  getReservationMetrics,
  listDecorationPackages,
  listReservations,
} from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { DecoracionesEnModal } from "@/components/reservas/decoraciones-en-modal";
import { FormularioEnModal } from "@/components/reservas/formulario-en-modal";
import { HorarioEnModal } from "@/components/reservas/horario-en-modal";
import { IndicadoresReservas } from "@/components/reservas/indicadores-reservas";
import { NewReservation } from "@/components/reservas/nueva-reserva";
import { ReservasVistas } from "@/components/reservas/reservas-vistas";
import type {
  DecorationPackage,
  Evento,
  HorarioDelNegocio,
  ReglasDeReserva,
  Reservation,
  ReservationConfirmation,
  ReservationMetrics,
} from "@/types";

export const metadata = { title: "Reservas" };

/**
 * Reservas del negocio: alta manual, tablero por estado (arrastrar y soltar),
 * calendario (mes/semana/lista) y horario.
 */
export default async function ReservasPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={UtensilsCrossed}
          title="Sin negocio asignado"
          description="Las reservas son de un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_RESERVAS");

  const businessId = user.businessId;

  if (!(await businessHasModule(businessId, "RESERVATIONS"))) {
    return (
      <PageContainer>
        <EmptyState
          icon={UtensilsCrossed}
          title="Este negocio no usa reservas"
          description="Activalo en Ajustes → Perfil si atiendes mesas o experiencias."
        />
      </PageContainer>
    );
  }

  const desde = new Date();
  desde.setDate(desde.getDate() - 7);
  const hasta = new Date();
  hasta.setDate(hasta.getDate() + 60);

  let horario: HorarioDelNegocio | null = null;
  let motivo: string | null = null;
  try {
    horario = await withValidSession(() => getHorario(businessId));
  } catch (e) {
    motivo = e instanceof BackendError ? e.message : String(e);
  }

  // Si fallan, el modal sigue mostrando el horario: las reglas son un extra.
  let reglas: ReglasDeReserva | null = null;
  try {
    reglas = await withValidSession(() => getReglasDeReserva(businessId));
  } catch {
    reglas = null;
  }

  let reservas: Reservation[] = [];
  let motivoReservas: string | null = null;
  try {
    reservas = await withValidSession(() =>
      listReservations(businessId, desde.toISOString(), hasta.toISOString()),
    );
  } catch (e) {
    motivoReservas = e instanceof BackendError ? e.message : String(e);
  }

  // Los eventos van al calendario como marcadores; si el modulo no esta, nada.
  let eventos: Evento[] = [];
  if (await businessHasModule(businessId, "EVENTS")) {
    try {
      eventos = await withValidSession(() => getEventos(businessId));
    } catch {
      eventos = [];
    }
  }

  // Si fallan, las reservas se ven igual: los paquetes, el resumen y los
  // indicadores son un extra.
  const [paquetes, confirmacion, formulario, indicadores, access] = await Promise.all([
    withValidSession(() => listDecorationPackages(businessId)).catch((): DecorationPackage[] => []),
    withValidSession(() => getReservationConfirmation(businessId)).catch(
      (): ReservationConfirmation | null => null,
    ),
    withValidSession(() => getFormularioDeReservas(businessId)).catch(
      (): FormularioDeReservas | null => null,
    ),
    withValidSession(() => getReservationMetrics(businessId)).catch((): ReservationMetrics | null => null),
    getAccess(),
  ]);
  const puedeEditar = can(access, "PUT_RESERVAS");
  const puedeAjustes = can(access, "PUT_AJUSTES_RESERVAS");
  // Decoraciones (paquetes y PDF) tienen su seccion; la confirmacion es de los ajustes.
  const puedeDecoraciones = can(access, "PUT_DECORACIONES") || can(access, "POST_DECORACIONES")
    || can(access, "DELETE_DECORACIONES");

  const enPie = reservas.filter((r) => r.active).length;

  return (
    <PageContainer>
      <PageHeader
        title="Reservas"
        description={
          reservas.length === 0
            ? "Lo que reserva la gente, por chat o a mano."
            : `${reservas.length} en el registro · ${enPie} en pie`
        }
        action={
          <div className="flex flex-wrap gap-2">
            {confirmacion && (
              <DecoracionesEnModal
                businessId={businessId}
                paquetes={paquetes}
                confirmacion={confirmacion}
                puedeEditar={puedeDecoraciones}
                puedeConfirmacion={puedeAjustes}
              />
            )}
            {formulario && (
              <FormularioEnModal
                businessId={businessId}
                formulario={formulario}
                puedeEditar={puedeAjustes}
                puedeImportar={can(access, "IMPORT_RESERVAS")}
              />
            )}
            {horario && (
              <HorarioEnModal
                businessId={businessId}
                horario={horario}
                reglas={reglas}
                puede={{
                  semana: can(access, "PUT_HORARIO"),
                  bloquear: can(access, "POST_HORARIO"),
                  quitar: can(access, "DELETE_HORARIO"),
                }}
                puedeReglas={puedeAjustes}
              />
            )}
            {can(access, "POST_RESERVAS") && <NewReservation businessId={businessId} paquetes={paquetes} />}
          </div>
        }
      />

      {motivo && !horario && (
        <Alert variant="error" className="mb-4">
          No se pudo cargar el horario. {motivo}
        </Alert>
      )}

      {motivoReservas ? (
        <Alert variant="error">No se pudieron cargar las reservas. {motivoReservas}</Alert>
      ) : (
        <ReservasVistas
          businessId={businessId}
          reservas={reservas}
          eventos={eventos}
          paquetes={paquetes}
          puedeEditar={puedeEditar}
          puedeEstado={can(access, "STATUS_RESERVAS")}
        />
      )}

      {/*
        Los indicadores van despues del tablero: la pantalla es para atender
        las reservas de hoy, y las tasas del mes se miran de vez en cuando.
      */}
      <div className="mt-8">
        <IndicadoresReservas indicadores={indicadores} />
      </div>
    </PageContainer>
  );
}
