import Link from "next/link";
import { notFound } from "next/navigation";
import { Globe } from "lucide-react";

import {
  BackendError,
  getSiteProject,
  getSiteUsage,
  listSiteMessages,
  listSiteModels,
} from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { NextlyRoot } from "@/components/sitios/nextly/nextly-root";
import { ProjectView } from "@/components/sitios/nextly/projects/views/project-view";
import type { SiteMessage, SiteModel, SiteProject, SiteUsage } from "@/types";

export const metadata = { title: "Sitio" };

export default async function SitioPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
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

  const access = await requirePage("GET_SITIOS");
  const puedeEditar = can(access, "PUT_SITIOS");

  let project: SiteProject;
  let messages: SiteMessage[];
  try {
    [project, messages] = await withValidSession(() =>
      Promise.all([getSiteProject(businessId, projectId), listSiteMessages(businessId, projectId)]),
    );
  } catch (e) {
    // Otro negocio, o un sitio borrado: el backend responde 404 (SIT-03).
    if (e instanceof BackendError && e.status === 404) notFound();
    return (
      <PageContainer>
        <div className="mx-auto max-w-md space-y-4">
          <Alert variant="error">
            {e instanceof BackendError && e.status === 403
              ? "No tienes permiso para ver este sitio."
              : e instanceof BackendError
                ? e.message
                : "No se pudo cargar el sitio."}
          </Alert>
          <Link href="/admin/sitios" className="text-sm font-medium text-primary hover:underline">
            Volver a Sitios
          </Link>
        </div>
      </PageContainer>
    );
  }

  let models: SiteModel[] = [];
  let usage: SiteUsage | null = null;
  const [m, u] = await Promise.allSettled([
    listSiteModels(businessId),
    puedeEditar ? getSiteUsage(businessId) : Promise.resolve(null),
  ]);
  if (m.status === "fulfilled") models = m.value;
  if (u.status === "fulfilled") usage = u.value;

  // La vista de proyecto de Nextly con el aspecto de v0 (components/sitios/nextly).
  return (
    <NextlyRoot>
      <ProjectView
        key={project.id}
        businessId={businessId}
        project={project}
        messages={messages}
        models={models}
        usage={usage}
        puedeEditar={puedeEditar}
        puedePublicar={can(access, "PUBLISH_SITIOS")}
        puedeDominios={{
          agregar: can(access, "POST_DOMINIOS"),
          verificar: can(access, "PUT_DOMINIOS"),
          quitar: can(access, "DELETE_DOMINIOS"),
        }}
      />
    </NextlyRoot>
  );
}
