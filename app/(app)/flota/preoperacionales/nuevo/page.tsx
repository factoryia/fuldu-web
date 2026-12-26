import { verFlota } from "@/lib/pantallas";
import {
  BackendError,
  getAsignacionesDeFlota,
  getConductores,
  getFormatoPreoperacional,
  getVehiculos,
} from "@/lib/api";
import { requirePage } from "@/lib/access";
import { conductorAsignable, hoyEnColombia, vehiculoAsignable } from "@/lib/flota";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { NuevoPreoperacional } from "@/components/flota/nuevo-preoperacional";

export const metadata = { title: "Nuevo preoperacional" };

export default async function NuevoPreoperacionalPage({ searchParams }: { searchParams: Promise<{ vehiculo?: string }> }) {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("PUT_VEHICULOS");
  const acceso = await requirePage("GET_CONDUCTORES");
  const { vehiculo } = await searchParams;

  let form: Parameters<typeof NuevoPreoperacional>[0] | null = null;
  let error: string | null = null;
  try {
    const [formato, vehiculos, conductores, asignaciones] = await withValidSession(() =>
      Promise.all([
        getFormatoPreoperacional(businessId),
        getVehiculos(businessId),
        getConductores(businessId),
        getAsignacionesDeFlota(businessId),
      ]),
    );
    const activos = conductores.map(conductorAsignable).filter((c) => c.activo);
    const disponibles = vehiculos.map(vehiculoAsignable).filter((v) => v.activo);
    form = {
      businessId,
      formato,
      hoy: hoyEnColombia(),
      quien: {
        en: "panel",
        vehiculos: disponibles,
        conductores: activos,
        vehiculoId: disponibles.some((v) => v.id === vehiculo) ? vehiculo! : "",
        conductorDe: Object.fromEntries(
          asignaciones
            .filter((a) => !a.hasta && activos.some((c) => c.id === a.conductorId))
            .map((a) => [a.vehiculoId, a.conductorId]),
        ),
      },
    };
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudo abrir el preoperacional.";
  }

  return (
    <MarcoDeFlota {...verFlota(acceso)} error={error}>
      {form && <NuevoPreoperacional {...form} />}
    </MarcoDeFlota>
  );
}
