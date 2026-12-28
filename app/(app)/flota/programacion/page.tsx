import { BackendError, getMensuales, getOpcionesDeServicio, getServicios } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { hoyEnColombia } from "@/lib/flota";
import { verFlota } from "@/lib/pantallas";
import { can } from "@/lib/permissions";
import { rangoDeServicios } from "@/lib/programacion";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { ProgramacionDeFlota } from "@/components/flota/programacion";
import type { AsignacionMensual, OpcionesDeServicio, Servicio } from "@/types";

export const metadata = { title: "Programación" };

export default async function ProgramacionPage({ searchParams }: { searchParams: Promise<{ desde?: string; hasta?: string }> }) {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_PROGRAMACION");
  const acceso = await getAccess();
  const hoy = hoyEnColombia();
  const { desde, hasta } = rangoDeServicios(await searchParams, hoy);

  let servicios: Servicio[] = [];
  let opciones: OpcionesDeServicio = { contratos: [], vehiculos: [], conductores: [] };
  let mensuales: AsignacionMensual[] = [];
  let error: string | null = null;
  try {
    [servicios, opciones, mensuales] = await withValidSession(() =>
      Promise.all([getServicios(businessId, desde, hasta), getOpcionesDeServicio(businessId), getMensuales(businessId)]),
    );
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudo cargar la programación.";
  }

  return (
    <MarcoDeFlota {...verFlota(acceso)} error={error}>
      <ProgramacionDeFlota
        businessId={businessId}
        servicios={servicios}
        opciones={opciones}
        mensuales={mensuales}
        desde={desde}
        hasta={hasta}
        hoy={hoy}
        puede={{ crear: can(acceso, "POST_PROGRAMACION"), editar: can(acceso, "PUT_PROGRAMACION") }}
      />
    </MarcoDeFlota>
  );
}
