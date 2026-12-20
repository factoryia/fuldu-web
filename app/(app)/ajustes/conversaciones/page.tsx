import { Archive, Bot, Clock, Plug, RotateCcw } from "lucide-react";

import { getAgentResume, getAutoClose, getContextReset, getDeactivation } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { TarjetaRegla } from "@/components/ajustes/tarjeta-regla";
import { CabeceraDeBandeja } from "@/components/canales/pestanas";
import { AutoCloseForm } from "@/components/ajustes/auto-close-form";
import { DeactivationForm } from "@/components/ajustes/deactivation-form";
import { AgentResumeForm } from "@/components/ajustes/agent-resume-form";
import { ContextResetForm } from "@/components/ajustes/context-reset-form";

export const metadata = { title: "Ajustes de la bandeja · Automático" };

export default async function ConversacionesAjustesPage() {
  const user = await getUser();
  const acceso = await getAccess();

  if (!user?.businessId || !can(acceso, "GET_AJUSTES_CONVERSACIONES")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Solo el dueno configura esto"
            description="Decide que se les manda a los clientes de toda la empresa y cuando se les cierra la conversacion."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  // Las cuatro en paralelo: son peticiones independientes y encadenarlas solo
  // sumaria latencias.
  const [settings, abandono, retoma, reinicio] = await withValidSession(() =>
    Promise.all([
      getAutoClose(businessId),
      getDeactivation(businessId),
      getAgentResume(businessId),
      getContextReset(businessId),
    ]),
  );

  return (
    <PageContainer>
      <div className="mx-auto w-full max-w-[680px]">
        <CabeceraDeBandeja activa="automatico" automatico plantillas={can(acceso, "GET_PLANTILLAS")} />
        <p className="-mt-2 mb-4 text-[13px] text-muted-foreground">
          Cosas que la bandeja hace sola para que no tengas que estar pendiente. Toca una para
          cambiarla.
        </p>
        <div className="space-y-3">
          <TarjetaRegla
            icono={Clock}
            titulo="Si el cliente deja de contestar"
            para="Le pregunta «¿sigues ahí?» y luego se despide. Aquí también está cuánto espera el asistente si respondes desde tu celular."
            activa={settings.enabled}
          >
            <AutoCloseForm businessId={businessId} settings={settings} />
          </TarjetaRegla>
          <TarjetaRegla
            icono={Archive}
            titulo="Limpiar saludos sueltos"
            para="Si alguien escribió una sola vez y no volvió, se quita de la bandeja. No se borra."
            activa={abandono.enabled}
          >
            <DeactivationForm businessId={businessId} settings={abandono} />
          </TarjetaRegla>
          <TarjetaRegla
            icono={Bot}
            titulo="Volver a activar el asistente"
            para="Si lo apagaste en un chat y se te olvidó, se prende solo pasadas unas horas."
            activa={(retoma.channels ?? []).some((c) => c.connected && c.enabled)}
          >
            <AgentResumeForm businessId={businessId} settings={retoma} />
          </TarjetaRegla>
          <TarjetaRegla
            icono={RotateCcw}
            titulo="Cuando un cliente vuelve días después"
            para="El asistente empieza de cero, sin arrastrar lo que le mostró antes. El historial se guarda."
            activa={(reinicio.channels ?? []).some((c) => c.connected && c.enabled)}
          >
            <ContextResetForm businessId={businessId} settings={reinicio} />
          </TarjetaRegla>
        </div>
      </div>
    </PageContainer>
  );
}
