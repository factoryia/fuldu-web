import { BackendError, getCatalogoDeFlota, getClientesDeTransporte, getContratos, getRequisitosDeServicio } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { verFlota } from "@/lib/pantallas";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { RequisitosDeFlota } from "@/components/flota/requisitos";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import type { ClienteDeTransporte, Contrato, ElementoDeCatalogo, RequisitoDeServicio } from "@/types";

export const metadata = { title: "Requisitos de servicio" };

export default async function RequisitosPage() {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_CONTRATOS");
  const acceso = await getAccess();

  let requisitos: RequisitoDeServicio[] = [];
  let clientes: ClienteDeTransporte[] = [];
  let contratos: Contrato[] = [];
  let catalogo: ElementoDeCatalogo[] = [];
  let error: string | null = null;
  try {
    [requisitos, clientes, contratos, catalogo] = await withValidSession(() =>
      Promise.all([
        getRequisitosDeServicio(businessId),
        getClientesDeTransporte(businessId),
        getContratos(businessId),
        getCatalogoDeFlota(businessId),
      ]),
    );
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudieron cargar los requisitos.";
  }

  return (
    <MarcoDeFlota {...verFlota(acceso)} error={error}>
      <RequisitosDeFlota
        businessId={businessId}
        requisitos={requisitos}
        clientes={clientes}
        contratos={contratos}
        catalogo={catalogo}
        puedeEditar={can(acceso, "PUT_CONTRATOS")}
      />
    </MarcoDeFlota>
  );
}
