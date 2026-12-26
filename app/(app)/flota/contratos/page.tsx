import { BackendError, getClientesDeTransporte, getContratos, getVehiculos } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { verFlota } from "@/lib/pantallas";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { ContratosDeFlota } from "@/components/flota/contratos";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import type { ClienteDeTransporte, Contrato, Vehiculo } from "@/types";

export const metadata = { title: "Contratos" };

export default async function ContratosPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_CONTRATOS");
  const acceso = await getAccess();

  let clientes: ClienteDeTransporte[] = [];
  let contratos: Contrato[] = [];
  let vehiculos: Vehiculo[] | null = null;
  let error: string | null = null;
  try {
    [clientes, contratos, vehiculos] = await withValidSession(() =>
      Promise.all([
        getClientesDeTransporte(businessId),
        getContratos(businessId),
        can(acceso, "GET_VEHICULOS") ? getVehiculos(businessId) : null,
      ]),
    );
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los contratos.";
  }

  return (
    <MarcoDeFlota {...verFlota(acceso)} error={error}>
      <ContratosDeFlota
        businessId={businessId}
        contratos={contratos}
        clientes={clientes}
        vehiculos={vehiculos}
        puede={{ crear: can(acceso, "POST_CONTRATOS"), editar: can(acceso, "PUT_CONTRATOS") }}
      />
    </MarcoDeFlota>
  );
}
