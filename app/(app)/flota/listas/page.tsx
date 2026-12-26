import { BackendError, getCatalogoDeFlota } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { FLOTA_GET } from "@/lib/pantallas";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { ListasDeFlota } from "@/components/flota/listas";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import type { ElementoDeCatalogo } from "@/types";

export const metadata = { title: "Listas de flota" };

export default async function ListasPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage(...FLOTA_GET);
  const acceso = await getAccess();

  let catalogo: ElementoDeCatalogo[] = [];
  let error: string | null = null;
  try {
    catalogo = await withValidSession(() => getCatalogoDeFlota(businessId));
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar las listas.";
  }

  return (
    <MarcoDeFlota vehiculos={can(acceso, "GET_VEHICULOS")} conductores={can(acceso, "GET_CONDUCTORES")} error={error}>
      <ListasDeFlota
        businessId={businessId}
        catalogo={catalogo}
        puede={{ vehiculos: can(acceso, "PUT_VEHICULOS"), conductores: can(acceso, "PUT_CONDUCTORES") }}
      />
    </MarcoDeFlota>
  );
}
