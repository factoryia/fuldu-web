import { Plug } from "lucide-react";
import { redirect } from "next/navigation";

import { BackendError, getEmailOauthSetup, listChannels } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { complementoCorreo, fichaDelCanal } from "@/lib/complementos";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { CorreoFicha } from "@/components/ajustes/correo-ficha";
import { Alert } from "@/components/ui/alert";

export const metadata = { title: "Complementos · Correo" };

export default async function CorreoComplementoPage({
  searchParams,
}: {
  searchParams: Promise<{ oauth?: string; cuenta?: string; app?: string; motivo?: string }>;
}) {
  const user = await getUser();
  const { oauth, cuenta, app, motivo } = await searchParams;
  const complemento = complementoCorreo(app);

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin negocio asignado"
            description="El correo se instala por empresa."
          />
        </div>
      </PageContainer>
    );
  }

  const acceso = await getAccess();
  if (!can(acceso, "GET_CANALES")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin permiso para instalar el correo"
            description="Puedes atender los correos desde Chats si ya esta conectado."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  const channels = await withValidSession(() => listChannels(businessId));
  // El buzon de ESTA ficha, no "el" del negocio: pueden estar los dos, y
  // mirar solo el provider daria por conectado Outlook porque hay un Gmail.
  const correo =
    channels.find(
      (c) => c.provider === "EMAIL" && fichaDelCanal(c.emailProvider) === complemento.id,
    ) ?? null;
  const setup = await setupOauthONada(businessId);

  return (
    <PageContainer>
      <CorreoFicha
        businessId={businessId}
        ficha={complemento.id}
        proveedor={complemento.proveedor}
        logo={complemento.logo}
        channel={correo}
        disponible={complemento.proveedor === "microsoft" ? setup.microsoft : setup.google}
        puede={{
          crear: can(acceso, "POST_CANALES"),
          cambiar: can(acceso, "PUT_CANALES"),
          quitar: can(acceso, "DELETE_CANALES"),
        }}
      >
        {oauth === "ok" && (
          <Alert variant="success">
            {cuenta ? `Buzon ${cuenta} conectado.` : "Buzon conectado."} Los correos
            nuevos entraran a Chats.
          </Alert>
        )}
        {oauth === "error" && (
          <Alert variant="error" title="No se pudo conectar el buzon">
            {motivo?.trim()
              ? motivo
              : "Vuelve a intentarlo y acepta todos los permisos del dialogo."}
          </Alert>
        )}
        {oauth === "cancelado" && (
          <Alert variant="info">Cerraste el dialogo antes de terminar. Nada cambio.</Alert>
        )}
      </CorreoFicha>
    </PageContainer>
  );
}

/**
 * Que proveedores tiene configurados el servidor.
 *
 * Si la consulta falla se responde que ninguno: el boton queda apagado con su
 * explicacion, que es mejor que ofrecer un dialogo que va a reventar.
 */
async function setupOauthONada(businessId: string): Promise<{ google: boolean; microsoft: boolean }> {
  try {
    return await getEmailOauthSetup(businessId);
  } catch (e) {
    // Solo 401 es sesion muerta. Un 404 aqui suele ser "oauth no configurado",
    // no "echa al dueno del panel".
    if (e instanceof BackendError && e.status === 401) {
      redirect("/logout?motivo=expirada");
    }
    return { google: false, microsoft: false };
  }
}
