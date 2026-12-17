import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Building2, CalendarClock, Mail, User } from "lucide-react";

import {
  BackendError,
  currentSupportSession,
  getSupportRequestDetail,
  listSupportEvidence,
  listSupportReports,
  listSupportStaff,
} from "@/lib/api";
import { getUser } from "@/lib/session";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/negocios/status-badge";
import { AgendarSoporte } from "@/components/superadmin/soporte/agendar-soporte";
import { EntrarComoSoporte } from "@/components/superadmin/soporte/entrar-como-soporte";
import { EvidenciasSolicitud } from "@/components/superadmin/soporte/evidencias-solicitud";
import { HistorialCitas } from "@/components/superadmin/soporte/historial-citas";
import {
  SOPORTE_ESTADO_AYUDA_PLATAFORMA,
  SOPORTE_ESTADO_LABEL,
  SOPORTE_ESTADO_TONO,
  fechaLarga,
} from "@/lib/soporte";
import type {
  OpenSupportSession,
  SupportEvidence,
  SupportReport,
  SupportStaff,
} from "@/types";

export const metadata = { title: "Solicitud de soporte" };

/**
 * Una solicitud de soporte, con todo lo que hace falta para atenderla.
 *
 * Contesta, en este orden: de quien es, que le pasa, quien lo escribio, y que se
 * ha hecho ya. La accion —ponerle fecha— esta arriba, junto al titulo, porque es
 * lo unico que se viene a hacer aqui.
 *
 * <h3>Lo que esta pantalla NO hace</h3>
 *
 * No empieza ni cierra el mantenimiento. Desde aqui se entra al negocio -eso ya
 * existe-, pero declarar que el trabajo empezo o termino es otra cosa y va con
 * la pantalla desde la que se trabaja dentro, que todavia no esta.
 *
 * Tampoco edita la solicitud. La escribio el cliente y es suya; cambiarle las
 * palabras desde un panel que el no ve convertiria su relato en el nuestro.
 *
 * <h3>Sobre el guardia de aqui</h3>
 *
 * Es de experiencia, no de seguridad: el backend responde 403 a quien no sea
 * super admin y 404 si la solicitud no existe. Mismo criterio que la ficha de un
 * negocio.
 */
export default async function SolicitudSoportePage({
  params,
}: {
  params: Promise<{ requestId: string }>;
}) {
  const [{ requestId }, user] = await Promise.all([params, getUser()]);

  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const detalle = await pedir(() => getSupportRequestDetail(requestId));

  // La lista de responsables no puede tumbar la pantalla: sin ella el
  // desplegable queda con "Yo", que es el caso normal de todas formas.
  let staff: SupportStaff[] = [];
  try {
    staff = await listSupportStaff();
  } catch {
    staff = [];
  }

  /*
    Y si quien mira ya tiene una sesion abierta, cual y donde.

    Se pregunta aqui y no al pulsar porque de eso depende que boton ofrecer:
    volver a la que hay, o cerrar la que quedo colgada en otro cliente. Sin este
    dato, lo unico que quedaba era el error de intentar entrar, que no lleva a
    ninguna parte.

    Un fallo no puede tumbar la pantalla: sin respuesta se ofrece entrar, y si
    resulta que habia una sesion abierta el backend lo dira igual.
  */
  let sesionAbierta: OpenSupportSession | null = null;
  try {
    sesionAbierta = await currentSupportSession();
  } catch {
    sesionAbierta = null;
  }

  /*
    Las actas de esta solicitud, con sus borradores.

    Se piden aqui y no dentro de cada fila: son una consulta para toda la
    pantalla, y una por cita habria sido pedir lo mismo tres veces en una
    solicitud reagendada. Un fallo no puede tumbar el detalle -lo importante de
    esta pantalla es atender, no redactar- y sin ellas cada mantenimiento
    terminado ofrece abrir el suyo, que es idempotente.
  */
  let reportes: SupportReport[] = [];
  try {
    reportes = await listSupportReports(requestId);
  } catch {
    reportes = [];
  }

  /*
    Las imagenes que adjunto el cliente, con su enlace firmado en este momento.

    Solo se piden si el detalle dice que hay alguna: la mayoria de las
    solicitudes no trae ninguna, y es una consulta que se ahorra. Un fallo no
    tumba la pantalla -se queda en null y la seccion ofrece reintentar-, porque
    sin ellas la solicitud se sigue pudiendo leer y atender.
  */
  let evidencias: SupportEvidence[] | null = [];
  if (detalle.evidenceCount > 0) {
    try {
      evidencias = await listSupportEvidence(requestId);
    } catch {
      evidencias = null;
    }
  }

  const { request, business } = detalle;
  const citaViva = detalle.appointments.find((c) => c.active) ?? null;

  return (
    <PageContainer>
      <Link
        href="/superadmin/soporte"
        className="mb-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Soporte tecnico
      </Link>

      <PageHeader
        title={business.name}
        description={`Solicitud del ${fechaLarga(request.createdAt)}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <AgendarSoporte
              requestId={request.id}
              staff={staff}
              yaAgendada={citaViva !== null}
              abierta={request.open}
            />
            {/*
              Entrar va DESPUES de agendar, y no al reves: no se entra a un
              negocio sin que tenga fecha puesta -el backend lo rechaza- porque
              avisarle cuando entramos es la mitad del trato. El orden de los dos
              botones cuenta ese orden.
            */}
            <EntrarComoSoporte
              requestId={request.id}
              businessId={business.id}
              businessName={business.name}
              sesionAbierta={sesionAbierta}
              cita={citaViva}
              responsable={citaViva?.assigneeName ?? null}
              abierta={request.open}
            />
          </div>
        }
      />

      <div className="space-y-6">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={SOPORTE_ESTADO_TONO[request.status]}>
              {SOPORTE_ESTADO_LABEL[request.status]}
            </Badge>
            <StatusBadge status={business.status} />
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            {SOPORTE_ESTADO_AYUDA_PLATAFORMA[request.status]}
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Dato icono={Building2} etiqueta="Negocio">
              <Link href={`/negocios/${business.id}`} className="hover:underline">
                {business.name}
              </Link>
              <p className="font-mono text-xs text-muted-foreground">{business.slug}</p>
            </Dato>

            <Dato icono={User} etiqueta="Lo pidio">
              {/* Puede faltar: la solicitud sobrevive a la cuenta que la
                  escribio, y un hueco se lee mejor que un nombre inventado. */}
              <p>{detalle.requesterName ?? "Cuenta retirada"}</p>
              {detalle.requesterEmail && (
                <p className="inline-flex items-center gap-1 break-all text-xs text-muted-foreground">
                  <Mail className="size-3 shrink-0" aria-hidden />
                  {detalle.requesterEmail}
                </p>
              )}
            </Dato>

            <Dato icono={CalendarClock} etiqueta="Programado">
              {citaViva ? (
                <p>{fechaLarga(citaViva.scheduledAt)}</p>
              ) : (
                <p className="text-muted-foreground">Sin fecha todavia</p>
              )}
            </Dato>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <CardHeader className="border-b border-border py-4 sm:px-6">
            <h2 className="text-sm font-medium">Lo que cuenta el cliente</h2>
            <p className="text-xs text-muted-foreground">
              Tal como lo escribio. No se edita desde aqui.
            </p>
          </CardHeader>
          <div className="p-4 sm:p-6">
            <p className="whitespace-pre-wrap text-sm">{request.description}</p>

            {/* Lo que conto en imagen, debajo de lo que conto en palabras. */}
            <div className="mt-5 border-t border-border pt-4">
              <EvidenciasSolicitud
                requestId={request.id}
                total={detalle.evidenceCount}
                iniciales={evidencias}
              />
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <CardHeader className="border-b border-border py-4 sm:px-6">
            <h2 className="text-sm font-medium">Historial de soporte</h2>
            <p className="text-xs text-muted-foreground">
              Todas las citas de esta solicitud, incluidas las que se cayeron.
            </p>
          </CardHeader>

          {detalle.appointments.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="Todavia no tiene fecha"
              description="Agenda el mantenimiento y el negocio lo vera en su pantalla de soporte."
            />
          ) : (
            <HistorialCitas
              citas={detalle.appointments}
              sesiones={detalle.sessions}
              reportes={reportes}
            />
          )}
        </Card>
      </div>
    </PageContainer>
  );
}

function Dato({
  icono: Icono,
  etiqueta,
  children,
}: {
  icono: typeof Building2;
  etiqueta: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <p className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.06em] text-subtle">
        <Icono className="size-3" aria-hidden />
        {etiqueta}
      </p>
      <div className="text-sm">{children}</div>
    </div>
  );
}

/**
 * Una consulta de la pantalla, con el 404 tratado como lo que es aqui.
 *
 * No se usa {@code withValidSession}: aquel convierte el 404 en cerrar sesion, y
 * esta bien donde nacio —para el dueno de un negocio, "tu negocio no existe"
 * significa que su sesion quedo huerfana—. Aqui no: un identificador que no
 * existe no dice nada sobre la sesion de soporte. Es el mismo criterio de la
 * ficha de un negocio.
 */
async function pedir<T>(consulta: () => Promise<T>): Promise<T> {
  try {
    return await consulta();
  } catch (e) {
    if (e instanceof BackendError && e.status === 401) {
      redirect("/logout?motivo=expirada");
    }
    if (e instanceof BackendError && e.status === 404) notFound();
    throw e;
  }
}
