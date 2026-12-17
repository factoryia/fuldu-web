import { Globe } from "lucide-react";

import { BackendError, getSiteUsage, listSiteModels, listSiteProjects } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { NextlyRoot } from "@/components/sitios/nextly/nextly-root";
import { HomePage } from "@/components/sitios/nextly/home/home-page";
import type { SiteModel, SiteProject, SiteUsage } from "@/types";

export const metadata = { title: "Sitios" };

export default async function SitiosPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Globe}
            title="Sin negocio asignado"
            description="Los sitios pertenecen a un negocio, y tu usuario no pertenece a ninguno."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;

  if (!(await businessHasModule(businessId, "SITES"))) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Globe}
            title="Sitios no está activo en este negocio"
            description="Actívalo en Ajustes → Perfil para crear páginas con IA."
          />
        </div>
      </PageContainer>
    );
  }

  /*
    Crear gasta creditos y escribe en nombre del negocio: lo hace quien
    administra. Ver los sitios y su codigo es de todo el equipo.
  */
  const access = await requirePage("GET_SITIOS");
  const puedeEditar = can(access, "POST_SITIOS");

  let projects: SiteProject[] | null = null;
  let motivo: string | null = null;
  try {
    projects = await withValidSession(() => listSiteProjects(businessId));
  } catch (e) {
    if (e instanceof BackendError && e.status === 403) {
      return (
        <PageContainer>
          <div className="mx-auto max-w-md">
            <EmptyState
              icon={Globe}
              title="Sin permiso para ver los sitios"
              description="Pídele a quien administra el negocio que te dé acceso."
            />
          </div>
        </PageContainer>
      );
    }
    motivo = e instanceof BackendError ? e.message : null;
  }

  // Modelos y creditos solo hacen falta para crear. Si fallan, se crea igual
  // sin la barra de creditos; sin modelos el formulario lo dice.
  let models: SiteModel[] = [];
  let usage: SiteUsage | null = null;
  if (puedeEditar) {
    const [m, u] = await Promise.allSettled([listSiteModels(businessId), getSiteUsage(businessId)]);
    if (m.status === "fulfilled") models = m.value;
    if (u.status === "fulfilled") usage = u.value;
  }

  if (!projects) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <Alert variant="error">{motivo ?? "No se pudieron cargar los sitios."}</Alert>
        </div>
      </PageContainer>
    );
  }

  // La portada de Nextly con el aspecto de v0 (components/sitios/nextly).
  return (
    <NextlyRoot>
      <HomePage
        businessId={businessId}
        projects={projects}
        models={models}
        usage={usage}
        puedeEditar={puedeEditar}
        puedeBorrar={can(access, "DELETE_SITIOS")}
      />
    </NextlyRoot>
  );
}
