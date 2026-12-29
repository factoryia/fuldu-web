import { BackendError, getEnlacesDePreoperacional, getPreoperacionales, getVehiculos } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { hoyEnColombia } from "@/lib/flota";
import { verFlota } from "@/lib/pantallas";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { Preoperacionales } from "@/components/flota/preoperacionales";
import type { EnlaceDePreoperacional, ResumenDePreoperacional, Vehiculo } from "@/types";

export const metadata = { title: "Preoperacional" };

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export default async function PreoperacionalesPage({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string; hasta?: string }>;
}) {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_VEHICULOS");
  await requirePage("GET_CONDUCTORES");
  const acceso = await getAccess();

  const q = await searchParams;
  const ahora = new Date();
  const hoy = hoyEnColombia(ahora);
  const hasta = FECHA.test(q.hasta ?? "") ? q.hasta! : hoy;
  const mesAntes = hoyEnColombia(new Date(ahora.getTime() - 30 * 86_400_000));
  const desde = FECHA.test(q.desde ?? "") ? q.desde! : hasta < mesAntes ? hasta : mesAntes;

  let vehiculos: Vehiculo[] = [];
  let deHoy: ResumenDePreoperacional[] = [];
  let hechos: ResumenDePreoperacional[] = [];
  let enlaces: EnlaceDePreoperacional[] = [];
  let error: string | null = null;
  try {
    [vehiculos, deHoy, hechos, enlaces] = await withValidSession(() =>
      Promise.all([
        getVehiculos(businessId),
        getPreoperacionales(businessId, hoy, hoy),
        getPreoperacionales(businessId, desde, hasta),
        getEnlacesDePreoperacional(businessId),
      ]),
    );
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los preoperacionales.";
  }

  return (
    <MarcoDeFlota {...verFlota(acceso)} error={error}>
      <Preoperacionales
        businessId={businessId}
        vehiculos={vehiculos}
        deHoy={deHoy}
        hechos={hechos}
        enlaces={enlaces}
        desde={desde}
        hasta={hasta}
        ahora={ahora.toISOString()}
        puedeHacer={can(acceso, "PUT_VEHICULOS")}
      />
    </MarcoDeFlota>
  );
}
