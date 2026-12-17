import { ShieldCheck } from "lucide-react";

import { getSecondFactor } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { SegundoPaso } from "@/components/ajustes/segundo-paso";

export const metadata = { title: "Seguridad" };

/**
 * La seguridad de la PROPIA cuenta.
 *
 * No pide ningun permiso: cada quien protege la suya, tambien un asesor. Y
 * nadie ve ni toca la de otro —ni el dueno la de su equipo, ni la plataforma
 * la de nadie—, porque apagarle el segundo paso a alguien es exactamente el
 * primer movimiento de quien quiere entrar como el.
 */
export default async function SeguridadPage() {
  const user = await getUser();
  if (!user) {
    return (
      <PageContainer>
        <EmptyState icon={ShieldCheck} title="Sin sesion" description="Vuelve a entrar." />
      </PageContainer>
    );
  }

  let estado = null;
  let motivo: string | null = null;
  try {
    estado = await withValidSession(() => getSecondFactor());
  } catch (e) {
    motivo = e instanceof Error ? e.message : String(e);
  }

  return (
    <PageContainer content>
      <PageHeader
        title="Seguridad"
        description="La verificacion en dos pasos de tu cuenta. Protege tus chats aunque alguien averigue tu contrasena."
      />

      {motivo || !estado ? (
        <Alert variant="error">No se pudo consultar el estado de tu cuenta. {motivo}</Alert>
      ) : (
        <SegundoPaso estado={estado} />
      )}
    </PageContainer>
  );
}
