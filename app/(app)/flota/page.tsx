import { BackendError, getVencimientosDeFlota } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { Vencimientos } from "@/components/flota/vencimientos";
import { FLOTA_GET } from "@/lib/pantallas";
import type { AvisoDeFlota } from "@/types";

export const metadata = { title: "Flota" };

/** Lo primero que se ve de la flota: que documento hay que resolver. El backend manda solo lo de cada permiso. */
export default async function FlotaPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage(...FLOTA_GET);
  const acceso = await getAccess();

  let avisos: AvisoDeFlota[] = [];
  let error: string | null = null;
  try {
    avisos = await withValidSession(() => getVencimientosDeFlota(businessId));
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los vencimientos.";
  }

  return (
    <MarcoDeFlota vehiculos={can(acceso, "GET_VEHICULOS")} conductores={can(acceso, "GET_CONDUCTORES")} error={error}>
      <Vencimientos avisos={avisos} />
    </MarcoDeFlota>
  );
}
