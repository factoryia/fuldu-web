import { BackendError, getDispatchRules } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { NavegacionDeInventario } from "@/components/admin/inventario/navegacion";
import { OperacionDelMotor } from "@/components/admin/inventario/operacion-del-motor";
import { ReglasDeDespachoAdmin } from "@/components/admin/inventario/reglas-de-despacho-admin";
import { Alert } from "@/components/ui/alert";

export const metadata = { title: "Reglas de despacho" };

/**
 * Tienda > Inventario > Reglas de despacho (motor de asignacion, Fase 1): grupos de ubicaciones, reglas por destino y
 * simulador. Solo con la autorizacion de la plataforma (modulo DISPATCH): sin ella el backend responde 403 y aqui se
 * dice en palabras. Las ventas siguen descontando como siempre.
 */
export default async function ReglasDeDespachoPage() {
  const acceso = await requirePage("GET_REGLAS_DESPACHO");
  const user = await getUser();
  const businessId = user!.businessId!;
  let reglas: Awaited<ReturnType<typeof getDispatchRules>> | null = null;
  let error: string | null = null;
  try {
    reglas = await withValidSession(() => getDispatchRules(businessId));
  } catch (e) {
    if (!(e instanceof BackendError)) throw e;
    error =
      e.status === 403
        ? "La asignacion y despacho por destino no esta autorizada para este negocio. La autoriza la plataforma."
        : e.message;
  }
  return (
    <AdminScroll>
      <AdminPageHeader
        title="Inventario"
        description="Desde que ubicaciones se abasteceria un pedido segun su destino. Solo lo ve el equipo."
      />
      <NavegacionDeInventario actual="/admin/inventario/despacho" conDespacho />
      {reglas && (
        <OperacionDelMotor
          key={`operacion-${reglas.status.operational}`}
          businessId={businessId}
          estado={reglas.status}
          puedeEncender={can(acceso, "PUT_REGLAS_DESPACHO")}
          puedeVincular={can(acceso, "PUT_UBICACIONES")}
        />
      )}
      {reglas ? (
        <ReglasDeDespachoAdmin
          // La version guardada como llave: tras un conflicto, "Actualizar la pantalla" trae otra version y el
          // formulario se vuelve a montar con lo guardado, no con los cambios viejos de esta pestana (CT-08).
          key={reglas.settings.version}
          businessId={businessId}
          inicial={reglas}
          puedeCambiar={can(acceso, "PUT_REGLAS_DESPACHO")}
          puedeSimular={can(acceso, "SIMULATE_REGLAS_DESPACHO") && can(acceso, "GET_INVENTARIO")}
        />
      ) : (
        <Alert variant="warning" title="No disponible" className="mt-4">
          {error}
        </Alert>
      )}
    </AdminScroll>
  );
}
