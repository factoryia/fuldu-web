import { redirect } from "next/navigation";

import { listSuperAdminActivity, listSuperAdmins } from "@/lib/api";
import { getUser } from "@/lib/session";
import { esAccionDelHistorial } from "@/lib/superadmins";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { HistorialSuperAdmins } from "@/components/superadmin/administradores/historial-superadmins";
import { SuperAdminsManager } from "@/components/superadmin/administradores/superadmins-manager";

export const metadata = { title: "Superadministradores" };

const RUTA = "/superadmin/administradores";

/**
 * Las cuentas que administran la plataforma entera.
 *
 * <h3>Sobre el guardia de aqui</h3>
 *
 * Es de experiencia, no de seguridad, como en las demas pantallas de
 * plataforma. Quien no sea superadministrador no deberia ver esto, pero quien
 * lo abra a mano se encuentra un 403 del backend, que es donde vive el permiso:
 * la cadena de seguridad lo exige para toda la ruta, {@code SuperAdminController}
 * lo vuelve a comprobar en la clase y en cada metodo, el rol de la sesion se
 * contrasta con la base en cada peticion, y el servicio vuelve a leer a quien
 * actua. El rol de la cookie que mira este guardia no
 * sirve de reja: la cookie no va firmada.
 *
 * Dentro de una sesion de soporte ni se llega aqui: `proxy.ts` saca de las
 * rutas de plataforma a quien esta atendiendo a un cliente, y el backend
 * tambien niega esta API desde un token de soporte.
 */
export default async function SuperadministradoresPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; action?: string }>;
}) {
  const user = await getUser();
  // A la raiz y no a una ruta fija: es ella la que sabe donde aterriza cada rol.
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const { page, action } = await searchParams;
  const pagina = Math.max(0, Number(page ?? 0) || 0);
  const accion = esAccionDelHistorial(action) ? action : undefined;

  const [roster, actividad] = await withValidSession(() =>
    Promise.all([listSuperAdmins(), listSuperAdminActivity(pagina, accion)]),
  );
  const activas = roster.items.filter((c) => c.enabled).length;

  return (
    <PageContainer>
      <PageHeader
        title="Superadministradores"
        description={
          `${roster.items.length} ${roster.items.length === 1 ? "cuenta" : "cuentas"} · ` +
          `${activas} ${activas === 1 ? "activa" : "activas"}. ` +
          "Tienen acceso a toda la plataforma: todos los negocios, sus planes y su soporte."
        }
      />

      <SuperAdminsManager roster={roster} />

      <HistorialSuperAdmins pagina={actividad} basePath={RUTA} accion={accion ?? null} />
    </PageContainer>
  );
}
