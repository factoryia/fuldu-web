import { redirect } from "next/navigation";

import { listPlans } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { PlanesManager } from "@/components/planes/planes-manager";

export const metadata = { title: "Planes" };

/**
 * El catalogo de planes, para quien administra la plataforma.
 *
 * Es de mezzi entero y no de un negocio: aqui se decide que se puede ofrecer,
 * a que precio, con que modulos y con que tope de usuarios. Que plan tiene
 * CADA negocio es otra pantalla.
 *
 * <h3>Se piden tambien los retirados</h3>
 *
 * Un plan retirado sigue existiendo -hay negocios que lo tienen asignado- y
 * esconderlo de la administracion seria fingir que no esta: quien viene a
 * mirar por que un cliente tiene un plan que ya no se vende no lo encontraria.
 * Salen marcados y no se pueden elegir para asignaciones nuevas, que es la
 * diferencia que importa.
 *
 * <h3>Sobre el guardia de aqui</h3>
 *
 * Es de experiencia, no de seguridad. Quien no sea super admin no deberia ver
 * esta pantalla, pero quien la abra a mano se encuentra un 403 del backend,
 * que es donde vive el permiso de verdad: cada endpoint de
 * {@code /api/platform/plans} lo comprueba por su cuenta. Mismo montaje que
 * {@code /plataforma} y {@code /negocios/[id]}.
 */
export default async function PlanesPage() {
  const user = await getUser();
  // A la raiz y no a una ruta fija: es ella la que sabe donde aterriza cada
  // rol, y repetir esa decision aqui seria tener dos sitios que se contradicen.
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const planes = await withValidSession(() => listPlans(true));
  const activos = planes.filter((p) => p.active).length;

  return (
    <PageContainer>
      <PageHeader
        title="Planes"
        description={
          planes.length === 0
            ? "Que se puede contratar: precio, periodo, modulos incluidos y tope de usuarios."
            : `${planes.length} ${planes.length === 1 ? "plan" : "planes"}` +
              (activos < planes.length ? ` · ${planes.length - activos} retirados` : "")
        }
      />

      <PlanesManager planes={planes} />
    </PageContainer>
  );
}
