import { redirect } from "next/navigation";

import { getGovernanceOverview, listPlatformAgentToolCategories, listPlatformAgentTools } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { CatalogoDeHerramientas } from "@/components/superadmin/herramientas/catalogo-de-herramientas";
import { TransicionDelGobierno } from "@/components/superadmin/herramientas/transicion-del-gobierno";

export const metadata = { title: "Herramientas de los agentes" };

/**
 * El catalogo de herramientas de los agentes de CLIENTES: que publica la
 * plataforma y como se clasifica (V248/V249). No son las herramientas del
 * asistente del equipo, que se venden negocio por negocio desde su ficha.
 *
 * <h3>Sobre el guardia de aqui</h3>
 *
 * Es de experiencia, no de seguridad, como en las demas pantallas de
 * plataforma: quien no sea superadministrador no deberia ver esto, pero quien
 * lo abra a mano se encuentra un 403 del backend, que es donde vive el permiso
 * (regla de ruta, @PreAuthorize en la clase y en cada metodo, y ni llaves de
 * API ni sesiones de soporte). Dentro de una sesion de soporte ni se llega:
 * `proxy.ts` saca de las rutas de plataforma.
 */
export default async function HerramientasDeLosAgentesPage() {
  const user = await getUser();
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const [herramientas, categorias] = await withValidSession(() =>
    Promise.all([listPlatformAgentTools(), listPlatformAgentToolCategories()]),
  );
  // La transicion de todos los negocios (fase 5): solo lee. Si no se puede
  // calcular, el catalogo se ensena igual.
  const transicion = await getGovernanceOverview().catch(() => null);

  return (
    <PageContainer>
      <PageHeader
        title="Herramientas de los agentes"
        description="Las acciones que la plataforma pone a disposicion de los agentes que atienden clientes: cuales estan publicadas y en que categorias se ordenan."
      />
      <CatalogoDeHerramientas inicial={herramientas} categorias={categorias} />
      <div className="mt-10">
        <TransicionDelGobierno inicial={transicion} />
      </div>
    </PageContainer>
  );
}
