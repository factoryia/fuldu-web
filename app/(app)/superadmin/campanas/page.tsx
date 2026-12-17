import { redirect } from "next/navigation";

import { getPlatformCampaignSettings } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { CampanasDeLaPlataforma } from "@/components/superadmin/campanas/campanas-de-la-plataforma";

export const metadata = { title: "Campanas de plantillas" };

/**
 * La configuracion de las campanas de plantillas de toda la plataforma: si se
 * envia, a que negocios y el horario limite. Antes eran variables de entorno;
 * desde la V196 viven en la base y se cambian aqui, sin desplegar.
 *
 * <h3>Sobre el guardia de aqui</h3>
 *
 * Es de experiencia, no de seguridad, como en las demas pantallas de
 * plataforma: quien no sea superadministrador no deberia ver esto, pero quien
 * lo abra a mano se encuentra un 403 del backend, que es donde vive el permiso
 * (regla de ruta, @PreAuthorize en la clase y en cada metodo, rol contrastado
 * con la base, y ni llaves de API ni sesiones de soporte). Dentro de una
 * sesion de soporte ni se llega: `proxy.ts` saca de las rutas de plataforma.
 */
export default async function CampanasDePlataformaPage() {
  const user = await getUser();
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const settings = await withValidSession(() => getPlatformCampaignSettings());

  return (
    <PageContainer>
      <PageHeader
        title="Campanas de plantillas"
        description="Si los negocios pueden enviar campanas de plantillas de WhatsApp, cuales y en que horario. Vale para toda la plataforma y tiene efecto sin reiniciar nada."
      />
      <CampanasDeLaPlataforma inicial={settings} />
    </PageContainer>
  );
}
