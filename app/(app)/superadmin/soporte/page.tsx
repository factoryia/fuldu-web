import { redirect } from "next/navigation";
import { CalendarCheck, CheckCircle2, Clock, LifeBuoy, SearchX } from "lucide-react";

import { getSupportBoard } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { formatNumero } from "@/lib/format";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperadminMetricCard } from "@/components/superadmin/superadmin-metric-card";
import { SinSolicitudes } from "@/components/superadmin/soporte/sin-solicitudes";
import { SoporteTabla } from "@/components/superadmin/soporte/soporte-tabla";
import { SoporteTabs, estadoDe } from "@/components/superadmin/soporte/soporte-tabs";

export const metadata = { title: "Soporte tecnico" };

/**
 * El tablero de soporte de la plataforma.
 *
 * Es la pantalla del reparto del dia: quien pidio ayuda, quien lleva mas tiempo
 * esperando, que hay agendado y para cuando. La ficha de un negocio es otra
 * pantalla y la analitica otra mas; aqui solo esta el proceso de soporte.
 *
 * <h3>Todo se resuelve en el servidor, en una sola llamada</h3>
 *
 * Las filas, las cifras y los negocios que nunca han pedido nada llegan juntos
 * porque describen el mismo instante: pedirlos por separado daria tres viajes
 * para dibujar una pantalla y, peor, tres fotos de momentos distintos
 * presentadas como una.
 *
 * El filtro viaja en la URL, asi que el resultado es enlazable —se le puede
 * pegar a un companero "las que estan en cola"—, sobrevive a un refresco y el
 * boton de atras hace lo que se espera.
 *
 * <h3>Las cuatro cifras no responden al filtro</h3>
 *
 * Describen el total, igual que las del censo de negocios. Si bajaran con cada
 * pestana no habria contra que comparar lo que se esta mirando, y desde
 * "Finalizadas" seria imposible ver que hay tres esperando.
 *
 * <h3>Sobre el guardia de aqui</h3>
 *
 * Es de experiencia, no de seguridad. Quien no sea super admin no deberia ver
 * esta pantalla, pero quien la abra a mano se encuentra un 403 del backend, que
 * es donde vive el permiso de verdad: {@code PlatformSupportController} lo
 * comprueba en la clase y en cada metodo. Mismo criterio que {@code /plataforma}
 * y {@code /superadmin/accesos}.
 */
export default async function SoportePlataformaPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; sesion?: string }>;
}) {
  const [user, filtros] = await Promise.all([getUser(), searchParams]);

  // A la raiz y no a una ruta fija: es ella la que sabe donde aterriza cada rol.
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const estado = estadoDe(filtros.status);
  const board = await withValidSession(() => getSupportBoard(estado ?? undefined));

  const enCola = board.counts.SOLICITADA ?? 0;
  const agendadas = board.counts.AGENDADA ?? 0;
  const enCurso = board.counts.EN_CURSO ?? 0;
  const finalizadas = board.counts.FINALIZADA ?? 0;

  return (
    <PageContainer>
      <PageHeader
        title="Soporte tecnico"
        description="Las solicitudes de mantenimiento de todos los clientes. Desde aqui se les pone fecha."
      />

      {/*
        Se vuelve aqui cuando una sesion de soporte se queda sin tiempo, y hay
        que decir por que: sin esto, la pantalla del negocio simplemente
        desaparece y parece que algo se rompio. El texto no dice de que negocio
        se salio -esta pantalla ya las lista todas- ni cuanto duraba: lo que hay
        que contestar es "que paso" y "que hago", y lo segundo es volver a
        entrar.
      */}
      {filtros.sesion === "expirada" && (
        <Alert variant="warning" title="La sesion de soporte se acabo" className="mb-6">
          Se agoto el tiempo y saliste del negocio. Tu sesion de plataforma sigue
          abierta: si necesitas seguir, entra otra vez desde la solicitud.
        </Alert>
      )}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SuperadminMetricCard
          icon={Clock}
          label="En cola"
          value={formatNumero(enCola)}
          footer={enCola === 0 ? "Nadie esperando" : "Esperan fecha"}
        />
        <SuperadminMetricCard
          icon={CalendarCheck}
          label="Agendadas"
          value={formatNumero(agendadas)}
          footer="Con fecha puesta"
        />
        <SuperadminMetricCard
          icon={LifeBuoy}
          label="En curso"
          value={formatNumero(enCurso)}
          footer="Alguien esta dentro"
        />
        <SuperadminMetricCard
          icon={CheckCircle2}
          label="Finalizadas"
          value={formatNumero(finalizadas)}
          footer="Con resultado escrito"
        />
      </div>

      <SoporteTabs activa={estado} counts={board.counts} />

      <div className="space-y-4">
        {board.rows.length === 0 ? (
          <div className="rounded-[var(--radius-lg,22px)] border border-[var(--sa-border-soft,var(--border))] bg-card">
            {estado ? (
              <EmptyState
                icon={SearchX}
                title="No hay solicitudes en ese estado"
                description="Prueba con otra pestana: las cifras de arriba son del total y dicen donde si hay algo."
              />
            ) : (
              <EmptyState
                icon={LifeBuoy}
                title="Todavia nadie ha pedido soporte"
                description="Cuando un negocio abra una solicitud desde su panel aparecera aqui, con el tiempo que lleva esperando."
              />
            )}
          </div>
        ) : (
          <SoporteTabla filas={board.rows} />
        )}

        <SinSolicitudes negocios={board.businessesNeverAsked} />
      </div>
    </PageContainer>
  );
}
