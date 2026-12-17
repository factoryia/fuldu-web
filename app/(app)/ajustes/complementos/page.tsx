import { Plug } from "lucide-react";

import { getConexionLucia, getConexionSiigo, getTienda, listChannels, listIntegrations } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { fichaDelCanal, fichaDeIntegracion } from "@/lib/complementos";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { ComplementosCatalog } from "@/components/ajustes/complementos-catalog";

export const metadata = { title: "Ajustes · Complementos" };

/**
 * Catalogo de complementos.
 *
 * Tres familias, y no se mezclan:
 *  - Canales: WhatsApp, Instagram, Facebook. Se conectan en Cuentas.
 *  - Modulos: PQRS, vacantes, agenda. Se encienden en el perfil.
 *  - Complementos: herramientas aparte. Correo, calendario y Drive.
 */
export default async function ComplementosPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin negocio asignado"
            description="Los complementos pertenecen a cada empresa."
          />
        </div>
      </PageContainer>
    );
  }

  if (!can(await getAccess(), "GET_INTEGRACIONES")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin permiso para administrar complementos"
            description="Un asesor atiende conversaciones; no instala herramientas."
          />
        </div>
      </PageContainer>
    );
  }

  const [canales, integraciones] = await withValidSession(async () => {
    const [ch, ints] = await Promise.all([
      listChannels(user.businessId!),
      listIntegrations(user.businessId!).catch(() => []),
    ]);
    return [ch, ints] as const;
  });

  // Una ficha por herramienta conectada. El correo vive en canales; el
  // calendario y Drive, en integraciones. Mezclarlos en "un correo" haria
  // que instalado dejara de querer decir nada.
  const delCorreo = canales
    .filter((ch) => ch.provider === "EMAIL")
    .map((ch) => fichaDelCanal(ch.emailProvider));
  const deIntegraciones = integraciones.map((i) => fichaDeIntegracion(i.type));

  // La tienda no vive en business_integrations -aquello es OAuth- asi que se
  // pregunta aparte. Si falla, el catalogo se pinta igual sin marcarla: no
  // poder decir si esta instalada no puede dejar sin complementos la pantalla.
  const conTienda = await withValidSession(() => getTienda(user.businessId!))
    .then((t) => t.conectada)
    .catch(() => false);

  // Los programas de facturacion, igual que la tienda: si no se puede preguntar, no se marcan.
  const [conSiigo, conLucia] = await Promise.all([
    withValidSession(() => getConexionSiigo(user.businessId!)).then(Boolean).catch(() => false),
    withValidSession(() => getConexionLucia(user.businessId!)).then(Boolean).catch(() => false),
  ]);

  const instalados = [
    ...delCorreo,
    ...deIntegraciones,
    ...(conTienda ? (["tienda"] as const) : []),
    ...(conSiigo ? (["siigo"] as const) : []),
    ...(conLucia ? (["lucia"] as const) : []),
  ].filter((id): id is NonNullable<typeof id> => id !== null);

  return (
    <PageContainer content>
      <ComplementosCatalog instalados={instalados} />
    </PageContainer>
  );
}
