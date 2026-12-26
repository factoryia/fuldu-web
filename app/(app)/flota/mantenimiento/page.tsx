import { BackendError, getAvisosDeMantenimiento, getMantenimientos, getVehiculos } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { hoyEnColombia } from "@/lib/flota";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { MantenimientosDeFlota } from "@/components/flota/mantenimientos";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import type { AvisoDeMantenimiento, Mantenimiento, Vehiculo } from "@/types";

export const metadata = { title: "Mantenimiento" };

export default async function MantenimientoPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_VEHICULOS");
  const acceso = await getAccess();

  let vehiculos: Vehiculo[] = [];
  let mantenimientos: Mantenimiento[] = [];
  let avisos: AvisoDeMantenimiento[] = [];
  let error: string | null = null;
  try {
    [vehiculos, mantenimientos, avisos] = await withValidSession(() =>
      Promise.all([getVehiculos(businessId), getMantenimientos(businessId), getAvisosDeMantenimiento(businessId)]),
    );
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudo cargar el mantenimiento.";
  }

  return (
    <MarcoDeFlota vehiculos={can(acceso, "GET_VEHICULOS")} conductores={can(acceso, "GET_CONDUCTORES")} error={error}>
      <MantenimientosDeFlota
        businessId={businessId}
        vehiculos={vehiculos}
        mantenimientos={mantenimientos}
        avisos={avisos}
        hoy={hoyEnColombia()}
        puedeEditar={can(acceso, "PUT_VEHICULOS")}
      />
    </MarcoDeFlota>
  );
}
