"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ExternalLinkIcon, GlobeIcon, MoreHorizontalIcon, Trash2Icon } from "lucide-react";
import { TimeAgo } from "@/components/sitios/nextly/time-ago";
import { useFuenteSitios } from "@/components/sitios/nextly/fuente";
import { confirmar } from "@/lib/confirmar";
import { ordenarProyectos } from "@/lib/sitios";
import type { SiteProject } from "@/types";

interface Props {
  businessId: string;
  projects: SiteProject[];
  /** DELETE_SITIOS: el menu de cada tarjeta, que es para borrar (permisos v2). */
  puedeEditar: boolean;
  /** POST_SITIOS: solo cambia el texto de la lista vacia. Sin pasarlo, lo mismo que puedeEditar. */
  puedeCrear?: boolean;
}

const VISIBLES = 6;

/** Los sitios del negocio (projects-list de Nextly), en tarjetas como las de v0. */
export const ProjectsList = ({ businessId, projects: proyectos, puedeEditar, puedeCrear = puedeEditar }: Props) => {
  const router = useRouter();
  const fuente = useFuenteSitios();
  const [borrados, setBorrados] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);

  // El mas reciente primero (por la ultima actividad).
  const projects = useMemo(
    () => ordenarProyectos(proyectos).filter((p) => !borrados.includes(p.id)),
    [proyectos, borrados]
  );

  const handleDelete = async (project: SiteProject) => {
    if (!(await confirmar({ titulo: `¿Borrar "${project.name}"?`, detalle: "Se borran el chat, las versiones y el código. No se puede deshacer.", accion: "Borrar sitio", peligro: true }))) return;
    const r = await fuente.borrarProyecto(businessId, project.id);
    if (r.ok) {
      setBorrados((b) => [...b, project.id]);
      toast.success("Sitio borrado");
      router.refresh();
    } else {
      toast.error(r.message);
    }
  };

  const displayedProjects = showAll ? projects : projects.slice(0, VISIBLES);
  const hasMoreProjects = !showAll && projects.length > VISIBLES;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-baseline gap-2 text-sm font-medium">
          Tus sitios
          {projects.length > 0 && <span className="text-xs font-normal text-muted-foreground">{projects.length}</span>}
        </h2>
        {hasMoreProjects && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Ver todos
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed px-6 py-12 text-center">
          <p className="text-sm font-medium">Todavía no tienes sitios</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            {puedeCrear
              ? "Describe arriba el sitio que quieres y aparecerá aquí."
              : "Cuando alguien del equipo cree uno, aparecerá aquí."}
          </p>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {displayedProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              puedeEditar={puedeEditar}
              onDelete={() => handleDelete(project)}
            />
          ))}
        </ul>
      )}
    </div>
  );
};

function ProjectCard({
  project,
  puedeEditar,
  onDelete,
}: {
  project: SiteProject;
  puedeEditar: boolean;
  onDelete: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const fuera = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  }, [menu]);

  return (
    <li className="group relative overflow-hidden rounded-xl border bg-card transition-colors hover:border-foreground/20">
      {/* Sin captura de la version: un lienzo neutro con la inicial, como un sitio en blanco. */}
      <div className="flex aspect-[16/9] items-center justify-center border-b bg-page">
        <span className="flex size-10 items-center justify-center rounded-lg border bg-background text-muted-foreground">
          <GlobeIcon className="size-4" aria-hidden />
        </span>
      </div>
      <div className="flex items-center gap-2 p-3">
        <div className="min-w-0 flex-1">
          <Link
            href={`/admin/sitios/${project.id}`}
            className="block truncate text-sm font-medium after:absolute after:inset-0 focus-visible:outline-none"
          >
            {project.name}
          </Link>
          <p className="mt-0.5 text-xs text-muted-foreground">
            <TimeAgo date={project.updatedAt || project.createdAt} />
          </p>
        </div>

        {puedeEditar && (
          <div ref={ref} className="relative z-10">
            <button
              type="button"
              aria-label={`Opciones de ${project.name}`}
              aria-expanded={menu}
              onClick={() => setMenu((m) => !m)}
              className="flex size-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition hover:bg-accent hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100 aria-expanded:bg-accent aria-expanded:opacity-100"
            >
              <MoreHorizontalIcon className="size-4" aria-hidden />
            </button>
            {menu && (
              <div className="absolute right-0 bottom-full z-20 mb-1 w-40 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95 duration-100">
                <Link
                  href={`/admin/sitios/${project.id}`}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
                >
                  <ExternalLinkIcon className="size-3.5" aria-hidden />
                  Abrir
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMenu(false);
                    onDelete();
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-destructive hover:bg-destructive/10"
                >
                  <Trash2Icon className="size-3.5" aria-hidden />
                  Borrar sitio
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
