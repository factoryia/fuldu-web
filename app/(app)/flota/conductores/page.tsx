import { BackendError, getConductores, getVencimientosDeFlota } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaManager } from "@/components/flota/flota-manager";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import type { AvisoDeFlota, Conductor } from "@/types";

export const metadata = { title: "Conductores" };

export default async function ConductoresPage({ searchParams }: { searchParams: Promise<{ ver?: string | string[] }> }) {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_CONDUCTORES");
  const acceso = await getAccess();
  const { ver } = await searchParams;
  const abrirId = typeof ver === "string" ? ver : null;

  let fichas: Conductor[] = [];
  let avisos: AvisoDeFlota[] = [];
  let error: string | null = null;
  try {
    [fichas, avisos] = await withValidSession(() =>
      Promise.all([getConductores(businessId), getVencimientosDeFlota(businessId)]),
    );
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los conductores.";
  }

  return (
    <MarcoDeFlota vehiculos={can(acceso, "GET_VEHICULOS")} conductores={can(acceso, "GET_CONDUCTORES")} error={error}>
      <FlotaManager
        // Llegar con otra ficha en la direccion abre la suya.
        key={abrirId}
        businessId={businessId}
        lista={{ dueno: "CONDUCTOR", fichas }}
        avisos={avisos}
        puedeCrear={can(acceso, "POST_CONDUCTORES")}
        puedeEditar={can(acceso, "PUT_CONDUCTORES")}
        abrirId={abrirId}
      />
    </MarcoDeFlota>
  );
}
