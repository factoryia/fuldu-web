import { BackendError, getServicio } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { hoyEnColombia } from "@/lib/flota";
import { SERVICIO_GET, SERVICIO_PUT, verFlota } from "@/lib/pantallas";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { ServicioDetalle } from "@/components/flota/servicio-detalle";
import type { Servicio } from "@/types";

export const metadata = { title: "Servicio" };

export default async function ServicioPage({ params }: { params: Promise<{ id: string }> }) {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage(...SERVICIO_GET);
  const acceso = await getAccess();
  const { id } = await params;

  let servicio: Servicio | null = null;
  let error: string | null = null;
  try {
    servicio = await withValidSession(() => getServicio(businessId, id));
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudo abrir el servicio.";
  }

  return (
    <MarcoDeFlota {...verFlota(acceso)} error={error}>
      {servicio && (
        <ServicioDetalle
          businessId={businessId}
          servicio={servicio}
          hoy={hoyEnColombia()}
          puedeMover={SERVICIO_PUT.some((p) => can(acceso, p))}
          puedeRepetir={can(acceso, "PUT_PROGRAMACION")}
          verPreoperacional={can(acceso, "GET_VEHICULOS") && can(acceso, "GET_CONDUCTORES")}
        />
      )}
    </MarcoDeFlota>
  );
}
