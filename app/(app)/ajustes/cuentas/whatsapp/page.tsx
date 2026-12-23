import { Plug } from "lucide-react";
import { redirect } from "next/navigation";

import {
  BackendError,
  getIntegration,
  getMetaAccount,
  getMetaNumberCandidates,
  getMetaSetup,
  getSetup,
  getUsoDeWhatsapp,
  getWhatsAppNumbers,
  listChannels,
  listAgents,
} from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { WhatsAppAccounts } from "@/components/cuentas/whatsapp-accounts";
import { UsoDeWhatsappPanel } from "@/components/cuentas/uso-de-whatsapp";
import { whatsappAccountLimit } from "@/lib/cuentas";

export const metadata = { title: "Cuentas · WhatsApp" };
export const dynamic = "force-dynamic";

export default async function WhatsAppCuentasPage({
  searchParams,
}: {
  searchParams: Promise<{ conectar?: string }>;
}) {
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
            title="Solo el dueno administra las cuentas"
            description="Tu puedes atender conversaciones desde Chats."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  const { conectar } = await searchParams;
  const [integration, setup, meta, canales, numeros, candidatos] = await withValidSession(() =>
    Promise.all([
      getIntegration(),
      getSetup(),
      getMetaSetup(businessId),
      listChannels(businessId),
      getWhatsAppNumbers(businessId).catch((e) => {
        if (e instanceof BackendError && e.status === 401) throw e;
        return [];
      }),
      // Los numeros de la cuenta vinculada, para elegir cual conectar. Si
      // Graph no responde, la pantalla se ve igual y sin ese bloque.
      getMetaNumberCandidates(businessId).catch((e) => {
        if (e instanceof BackendError && e.status === 401) throw e;
        return [];
      }),
    ]),
  );
  // Quien contesta por cada numero. Si falla, la pantalla se ve igual sin esa
  // linea: conectar numeros -a lo que se viene aqui- no depende de ello.
  const agentes = await withValidSession(() => listAgents(businessId))
    .then((lista) => lista.filter((a) => a.enabled).map((a) => ({ id: a.id, name: a.name, channel: a.channel })))
    .catch(() => undefined);

  // Lo que cobra Meta este mes. Si falla, la pantalla se ve igual sin el bloque:
  // es un aviso, no lo que se viene a hacer aqui.
  const uso = await withValidSession(() => getUsoDeWhatsapp(businessId)).catch(() => null);

  const metaAccount = await wabaONada(businessId);
  const deWhatsApp = canales.filter(
    (c) => c.provider === "META" || c.provider === "YCLOUD",
  );
  const limit = whatsappAccountLimit(setup.plan);

  return (
    <PageContainer>
      <div className="mx-auto w-full max-w-5xl">
      <WhatsAppAccounts
        businessId={businessId}
        businessName={setup.name}
        wabaId={metaAccount?.wabaId ?? null}
        channels={deWhatsApp}
        numbers={numeros}
        candidates={candidatos}
        agentes={agentes}
        integration={integration}
        plan={setup.plan}
        limit={limit}
        meta={meta}
        abrirAlEntrar={conectar === "1"}
        puede={{
          crear: can(acceso, "POST_CANALES"),
          cambiar: can(acceso, "PUT_CANALES"),
          quitar: can(acceso, "DELETE_CANALES"),
        }}
      />
      {uso && (
        <div className="mt-8">
          <UsoDeWhatsappPanel uso={uso} />
        </div>
      )}
      </div>
    </PageContainer>
  );
}

/** Sin cuenta de plantillas no hay WABA que mostrar. Un 404 no es sesion muerta. */
async function wabaONada(businessId: string) {
  try {
    return await getMetaAccount(businessId);
  } catch (e) {
    if (e instanceof BackendError && e.status === 401) {
      redirect("/logout?motivo=expirada");
    }
    return null;
  }
}
