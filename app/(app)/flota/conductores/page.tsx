import { BackendError, getConductores, getTodosLosDocumentosDeFlota, getVencimientosDeFlota } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { hoyEnColombia } from "@/lib/flota";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaManager } from "@/components/flota/flota-manager";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import type { AvisoDeFlota, Conductor, DocumentoDeFlota } from "@/types";

export const metadata = { title: "Conductores" };

export default async function ConductoresPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_CONDUCTORES");
  const acceso = await getAccess();

  let fichas: Conductor[] = [];
  let avisos: AvisoDeFlota[] = [];
  let documentos: DocumentoDeFlota[] = [];
  let error: string | null = null;
  try {
    [fichas, avisos, documentos] = await withValidSession(() =>
      Promise.all([
        getConductores(businessId),
        getVencimientosDeFlota(businessId),
        getTodosLosDocumentosDeFlota(businessId, "CONDUCTOR"),
      ]),
    );
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los conductores.";
  }

  return (
    <MarcoDeFlota vehiculos={can(acceso, "GET_VEHICULOS")} conductores={can(acceso, "GET_CONDUCTORES")} error={error}>
      <FlotaManager
        businessId={businessId}
        lista={{ dueno: "CONDUCTOR", fichas }}
        avisos={avisos}
        documentos={documentos}
        hoy={hoyEnColombia()}
        puedeCrear={can(acceso, "POST_CONDUCTORES")}
        puedeEditar={can(acceso, "PUT_CONDUCTORES")}
      />
    </MarcoDeFlota>
  );
}
