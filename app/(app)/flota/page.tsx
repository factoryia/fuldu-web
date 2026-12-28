import { redirect } from "next/navigation";

import { BackendError, getVencimientosDeFlota } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { Vencimientos } from "@/components/flota/vencimientos";
import { FLOTA_GET, verFlota } from "@/lib/pantallas";
import type { AvisoDeFlota } from "@/types";

export const metadata = { title: "Flota" };

/** Lo primero que se ve de la flota: que documento hay que resolver. El backend manda solo lo de cada permiso. */
export default async function FlotaPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage(...FLOTA_GET);
  const ve = verFlota(await getAccess());
  // El menu trae aqui a todos: quien no ve las fichas no tiene vencimientos que mirar.
  if (!ve.vehiculos && !ve.conductores) {
    redirect(ve.programacion ? "/flota/programacion" : ve.contratos ? "/flota/contratos" : "/flota/mis-servicios");
  }

  let avisos: AvisoDeFlota[] = [];
  let error: string | null = null;
  try {
    avisos = await withValidSession(() => getVencimientosDeFlota(businessId));
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los vencimientos.";
  }

  return (
    <MarcoDeFlota {...ve} error={error}>
      <Vencimientos avisos={avisos} />
    </MarcoDeFlota>
  );
}
