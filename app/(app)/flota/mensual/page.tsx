import { BackendError, getMensuales, getOpcionesDeServicio } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { hoyEnColombia } from "@/lib/flota";
import { verFlota } from "@/lib/pantallas";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { MensualesDeFlota } from "@/components/flota/mensuales";
import type { AsignacionMensual, OpcionesDeServicio } from "@/types";

export const metadata = { title: "Asignación mensual" };

export default async function MensualPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_PROGRAMACION");
  const acceso = await getAccess();

  let asignaciones: AsignacionMensual[] = [];
  let opciones: OpcionesDeServicio = { contratos: [], vehiculos: [], conductores: [] };
  let error: string | null = null;
  try {
    [asignaciones, opciones] = await withValidSession(() => Promise.all([getMensuales(businessId), getOpcionesDeServicio(businessId)]));
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar las asignaciones.";
  }

  return (
    <MarcoDeFlota {...verFlota(acceso)} error={error}>
      <MensualesDeFlota
        businessId={businessId}
        asignaciones={asignaciones}
        opciones={opciones}
        hoy={hoyEnColombia()}
        puede={{ crear: can(acceso, "POST_PROGRAMACION"), editar: can(acceso, "PUT_PROGRAMACION") }}
      />
    </MarcoDeFlota>
  );
}
