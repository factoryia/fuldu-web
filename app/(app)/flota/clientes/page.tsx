import { BackendError, getClientesDeTransporte } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { verFlota } from "@/lib/pantallas";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { ClientesDeFlota } from "@/components/flota/clientes";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import type { ClienteDeTransporte } from "@/types";

export const metadata = { title: "Clientes de transporte" };

export default async function ClientesPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_CONTRATOS");
  const acceso = await getAccess();

  let clientes: ClienteDeTransporte[] = [];
  let error: string | null = null;
  try {
    clientes = await withValidSession(() => getClientesDeTransporte(businessId));
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los clientes.";
  }

  return (
    <MarcoDeFlota {...verFlota(acceso)} error={error}>
      <ClientesDeFlota
        businessId={businessId}
        clientes={clientes}
        puede={{ crear: can(acceso, "POST_CONTRATOS"), editar: can(acceso, "PUT_CONTRATOS") }}
      />
    </MarcoDeFlota>
  );
}
