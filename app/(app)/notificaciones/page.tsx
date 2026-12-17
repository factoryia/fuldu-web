import { AlertTriangle, Bell } from "lucide-react";

import { getNotifications } from "@/lib/api";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ListaAvisos } from "@/components/notificaciones/lista-avisos";
import type { NotificationInbox } from "@/types";

export const metadata = { title: "Notificaciones" };

/**
 * La campana del panel: lo que hay que mirar.
 *
 * <b>Es de la persona, no del negocio.</b> No hay guardia de rol aqui y no
 * falta: un asesor tiene los suyos, un dueno los suyos, y ninguno puede ver los
 * del otro porque el backend saca el destinatario del token. Por eso tampoco
 * hay filtro de negocio en ninguna llamada.
 *
 * <b>No es la bitacora.</b> El Registro de actividad responde "quien cambio
 * esto en mi negocio" y guarda IP y dispositivo; esto responde "que tengo que
 * mirar yo". Un mismo hecho puede estar en las dos, contado distinto.
 */
export default async function NotificacionesPage() {
  let avisos: NotificationInbox | null;
  try {
    avisos = await withValidSession(getNotifications);
  } catch {
    avisos = null;
  }

  return (
    <PageContainer content>
      <PageHeader
        title="Notificaciones"
        description="Lo que ha pasado con tu cuenta y con tu soporte tecnico."
      />

      {avisos === null ? (
        <Card>
          <EmptyState
            icon={AlertTriangle}
            title="No pudimos cargar tus avisos"
            description="Vuelve a intentarlo en un momento. Los avisos siguen guardados: esto solo afecta a la consulta."
          />
        </Card>
      ) : avisos.items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Bell}
            title="No tienes avisos"
            description="Aqui apareceran las novedades de tu cuenta: cuando agendemos un mantenimiento, cuando cambie de fecha, y cuando alguien de soporte entre a tu negocio."
          />
        </Card>
      ) : (
        <ListaAvisos avisos={avisos.items} />
      )}
    </PageContainer>
  );
}
