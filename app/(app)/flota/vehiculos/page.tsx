import { BackendError, getVehiculos, getVencimientosDeFlota } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaManager } from "@/components/flota/flota-manager";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import type { AvisoDeFlota, Vehiculo } from "@/types";

export const metadata = { title: "Vehículos" };

export default async function VehiculosPage({ searchParams }: { searchParams: Promise<{ ver?: string | string[] }> }) {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_VEHICULOS");
  const acceso = await getAccess();
  const { ver } = await searchParams;
  const abrirId = typeof ver === "string" ? ver : null;

  let fichas: Vehiculo[] = [];
  let avisos: AvisoDeFlota[] = [];
  let error: string | null = null;
  try {
    [fichas, avisos] = await withValidSession(() =>
      Promise.all([getVehiculos(businessId), getVencimientosDeFlota(businessId)]),
    );
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los vehículos.";
  }

  return (
    <MarcoDeFlota vehiculos={can(acceso, "GET_VEHICULOS")} conductores={can(acceso, "GET_CONDUCTORES")} error={error}>
      <FlotaManager
        // Llegar con otra ficha en la direccion abre la suya.
        key={abrirId}
        businessId={businessId}
        lista={{ dueno: "VEHICULO", fichas }}
        avisos={avisos}
        puedeCrear={can(acceso, "POST_VEHICULOS")}
        puedeEditar={can(acceso, "PUT_VEHICULOS")}
        abrirId={abrirId}
      />
    </MarcoDeFlota>
  );
}
