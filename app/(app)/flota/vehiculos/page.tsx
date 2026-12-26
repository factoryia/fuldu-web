import { BackendError, getVehiculos, getTodosLosDocumentosDeFlota, getVencimientosDeFlota } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { hoyEnColombia } from "@/lib/flota";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaManager } from "@/components/flota/flota-manager";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import type { AvisoDeFlota, DocumentoDeFlota, Vehiculo } from "@/types";

export const metadata = { title: "Vehículos" };

export default async function VehiculosPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_VEHICULOS");
  const acceso = await getAccess();

  let fichas: Vehiculo[] = [];
  let avisos: AvisoDeFlota[] = [];
  let documentos: DocumentoDeFlota[] = [];
  let error: string | null = null;
  try {
    [fichas, avisos, documentos] = await withValidSession(() =>
      Promise.all([
        getVehiculos(businessId),
        getVencimientosDeFlota(businessId),
        getTodosLosDocumentosDeFlota(businessId, "VEHICULO"),
      ]),
    );
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los vehículos.";
  }

  return (
    <MarcoDeFlota vehiculos={can(acceso, "GET_VEHICULOS")} conductores={can(acceso, "GET_CONDUCTORES")} error={error}>
      <FlotaManager
        businessId={businessId}
        lista={{ dueno: "VEHICULO", fichas }}
        avisos={avisos}
        documentos={documentos}
        hoy={hoyEnColombia()}
        puedeCrear={can(acceso, "POST_VEHICULOS")}
        puedeEditar={can(acceso, "PUT_VEHICULOS")}
      />
    </MarcoDeFlota>
  );
}
