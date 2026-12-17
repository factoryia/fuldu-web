import { Plug } from "lucide-react";

import { getSocialSetup, listAgents, listChannels } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { SocialPanel } from "@/components/cuentas/social-panel";

/**
 * Instagram o Facebook, cada uno en su pantalla.
 *
 * Se conectan con el mismo dialogo de Meta -Instagram entra por la pagina de
 * Facebook enlazada- pero no se listan juntos: quien busca Instagram no tiene
 * que ver Messenger, y al reves. El alta vive en un modal.
 */
export async function SocialAccounts({ red }: { red: "instagram" | "facebook" }) {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin negocio asignado"
            description="Las cuentas pertenecen a cada empresa. Un super administrador las gestiona desde Negocios."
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
            title="Sin permiso para administrar cuentas"
            description="Tu puedes atender conversaciones desde Chats."
          />
        </div>
      </PageContainer>
    );
  }

  const [setup, canales] = await withValidSession(() =>
    Promise.all([getSocialSetup(user.businessId!), listChannels(user.businessId!)]),
  );

  // Quien contesta de verdad por estos canales. Si falla, la pantalla sigue
  // sin esa linea: saber cual es el agente es util, pero conectar cuentas
  // -que es a lo que se viene aqui- no puede depender de ello.
  const agentes = await withValidSession(() => listAgents(user.businessId!))
    .then((lista) =>
      lista.filter((a) => a.enabled).map((a) => ({ id: a.id, name: a.name, channel: a.channel })),
    )
    .catch(() => undefined);

  const instagram = canales.filter((c) => c.provider === "INSTAGRAM");
  const facebook = canales.filter((c) => c.provider === "FACEBOOK");
  const propios = red === "instagram" ? instagram : facebook;
  const hermana = (red === "instagram" ? facebook[0] : instagram[0]) ?? null;

  return (
    <PageContainer>
      <SocialPanel
        red={red}
        businessId={user.businessId}
        setup={setup}
        channels={propios}
        hermana={hermana?.senderRef ?? hermana?.accountRef ?? null}
        agentes={agentes}
        puede={{
          crear: can(acceso, "POST_CANALES"),
          cambiar: can(acceso, "PUT_CANALES"),
          quitar: can(acceso, "DELETE_CANALES"),
        }}
      />
    </PageContainer>
  );
}
