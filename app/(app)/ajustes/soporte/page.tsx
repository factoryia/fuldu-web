import { AlertTriangle, LifeBuoy, ShieldCheck } from "lucide-react";

import { listConversationAccess, listSupportRequests } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PermisoDeChats } from "@/components/ajustes/permiso-de-chats";
import { SoporteForm } from "@/components/ajustes/soporte-form";
import { SoporteHistorial } from "@/components/ajustes/soporte-historial";
import type { ConversationAccess, SupportRequest } from "@/types";

export const metadata = { title: "Ajustes · Soporte tecnico" };

/**
 * Soporte tecnico del negocio.
 *
 * El historial vive en la pagina; pedir ayuda abre un modal. Es donde el
 * cliente cuenta que le pasa y ve en que va.
 */
export default async function SoportePage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_SOPORTE")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={ShieldCheck}
            title="Solo el dueno pide soporte tecnico"
            description="Desde aqui se abre una solicitud a nombre del negocio y alguien de Mezzi entra a revisarlo. Por eso no esta abierto a todo el equipo."
          />
        </div>
      </PageContainer>
    );
  }

  let solicitudes: SupportRequest[] | null;
  try {
    solicitudes = await withValidSession(() => listSupportRequests());
  } catch {
    solicitudes = null;
  }

  /*
    Lo que soporte le esta pidiendo al negocio ahora mismo.

    Va en esta pantalla y no en una nueva porque es donde el dueno ya viene a
    mirar lo de soporte: una pantalla aparte para un aviso que aparece dos veces
    al ano seria una pantalla que nadie encuentra el dia que aparece.

    Un fallo aqui no puede tumbar el historial: sin la lista no hay nada que
    decidir, y lo de abajo se lee igual.
  */
  let permisos: ConversationAccess[] = [];
  try {
    permisos = await listConversationAccess();
  } catch {
    permisos = [];
  }

  const pedir = <SoporteForm />;

  return (
    <PageContainer content>
      <PageHeader
        title="Soporte tecnico"
        description="Pide una revision o un mantenimiento. Nosotros te asignamos la fecha y la hora."
        action={pedir}
      />

      <div className="space-y-6">
        {/*
          Arriba del todo y antes del historial: es lo unico de esta pantalla
          que espera una decision, y lo demas solo cuenta lo que ya paso.
        */}
        <PermisoDeChats permisos={permisos} />

        {solicitudes === null ? (
          <Card>
            <EmptyState
              icon={AlertTriangle}
              title="No pudimos cargar tus solicitudes"
              description="Vuelve a intentarlo en un momento. Las solicitudes siguen guardadas: esto solo afecta a la consulta."
              action={pedir}
            />
          </Card>
        ) : solicitudes.length === 0 ? (
          <Card>
            <EmptyState
              icon={LifeBuoy}
              title="Todavia no has pedido soporte"
              description="Cuando envies una solicitud aparecera aqui, con su estado y con la fecha del mantenimiento en cuanto la tenga."
              action={pedir}
            />
          </Card>
        ) : (
          <SoporteHistorial solicitudes={solicitudes} />
        )}

        <Alert variant="info">
          Esto es soporte de la <strong>plataforma</strong>: la cuenta, los canales, el
          agente, la tienda. Las peticiones y quejas de tus propios clientes se
          gestionan en PQRS, que es otra pantalla.
        </Alert>
      </div>
    </PageContainer>
  );
}
