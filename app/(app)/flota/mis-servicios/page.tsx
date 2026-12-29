import { BackendError, getMisServicios } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { hoyEnColombia } from "@/lib/flota";
import { verFlota } from "@/lib/pantallas";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { MisServicios } from "@/components/flota/mis-servicios";
import type { AgendaDeConductor } from "@/types";

export const metadata = { title: "Mis servicios" };

/** Lo del conductor que entra. El backend lo reconoce por el correo de su ficha. */
export default async function MisServiciosPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_MIS_SERVICIOS");

  let agenda: AgendaDeConductor | null = null;
  let error: string | null = null;
  try {
    agenda = await withValidSession(() => getMisServicios(businessId));
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar tus servicios.";
  }

  return (
    <MarcoDeFlota {...verFlota(await getAccess())} error={error}>
      {agenda && <MisServicios agenda={agenda} hoy={hoyEnColombia()} />}
    </MarcoDeFlota>
  );
}
