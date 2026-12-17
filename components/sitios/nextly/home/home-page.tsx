"use client";

import ProjectForm from "@/components/sitios/nextly/home/project-form";
import { Announcement, AnnouncementTitle } from "@/components/sitios/nextly/21stdev/announcement";
import { ProjectsList } from "@/components/sitios/nextly/home/projects-list";
import { cn } from "@/lib/utils";
import { textoDeCreditos } from "@/lib/sitios";
import type { SiteModel, SiteProject, SiteUsage } from "@/types";

/**
 * La portada de Sitios: la de Nextly con la sesion iniciada ((home)/page.tsx)
 * con el aspecto de v0: aviso, titulo sobrio, el cuadro de pedido al centro,
 * sugerencias y los sitios recientes debajo. Sin barra ni pie: los pone el
 * panel.
 */
interface Props {
  businessId: string;
  projects: SiteProject[];
  models: SiteModel[];
  usage: SiteUsage | null;
  /** POST_SITIOS: crear un sitio gasta creditos del negocio. */
  puedeEditar: boolean;
  /** DELETE_SITIOS (permisos v2). Sin pasarlo, lo mismo que puedeEditar. */
  puedeBorrar?: boolean;
}

export const HomePage = ({ businessId, projects, models, usage, puedeEditar, puedeBorrar = puedeEditar }: Props) => {
  const agotados = usage != null && usage.remaining <= 0;
  // En Nextly el aviso pedia una estrella en GitHub; aqui dice los creditos del mes.
  const aviso = usage ? textoDeCreditos(usage).replace(/\.$/, "") : "Nuevo: crea sitios con IA";

  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <section className="mx-auto w-full max-w-2xl px-4 pt-[12vh] pb-14 sm:px-6">
        <div className="flex justify-center">
          <Announcement>
            <AnnouncementTitle>
              <span
                aria-hidden
                className={cn("size-1.5 rounded-full", agotados ? "bg-destructive" : "bg-emerald-500")}
              />
              {aviso}
            </AnnouncementTitle>
          </Announcement>
        </div>
        <h1 className="mt-5 text-center text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          ¿Qué quieres crear?
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground sm:text-base">
          Describe tu sitio y la IA lo construye. Lo ves en vivo y pides cambios por chat.
        </p>
        <div className="mt-8">
          <ProjectForm businessId={businessId} models={models} usage={usage} puedeEditar={puedeEditar} />
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6">
        <ProjectsList businessId={businessId} projects={projects} puedeEditar={puedeBorrar} puedeCrear={puedeEditar} />
      </section>
    </main>
  );
};

export default HomePage;
