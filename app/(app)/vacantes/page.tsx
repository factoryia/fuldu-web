import { Briefcase } from "lucide-react";

import { listVacancies } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { VacancyFilters } from "@/components/vacantes/vacancy-filters";
import { VacancyManager } from "@/components/vacantes/vacancy-manager";

export const metadata = { title: "Trabaja con nosotros" };

export default async function VacantesPage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string; branch?: string }>;
}) {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Briefcase}
            title="Sin negocio asignado"
            description="Las vacantes pertenecen a un negocio, y tu usuario no pertenece a ninguno."
          />
        </div>
      </PageContainer>
    );
  }

  /*
    Ver la pantalla es VIEW_VACANTES; crear, editar y cambiar cupos sigue
    siendo MANAGE_VACANCIES. El backend responde 403 sin el primero, y ese 403
    no lo convierte withValidSession en nada amable: revienta al error
    boundary. Por eso el permiso se comprueba aqui, antes de pedir nada.
  */
  const access = await requirePage("GET_VACANTES");
  const puedeEditar = can(access, "PUT_VACANTES");

  const businessId = user.businessId;

  if (!(await businessHasModule(businessId, "VACANCIES"))) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Briefcase}
            title="Este negocio no publica vacantes"
            description="Activalo en Ajustes → Perfil si contratas por WhatsApp."
          />
        </div>
      </PageContainer>
    );
  }
  const { city, branch } = await searchParams;

  /*
    Se pide la lista completa y se filtra aqui, no en el backend: los selects
    del filtro necesitan todas las ciudades y sedes existentes para ofrecerlas,
    y pedir dos listas para pintar una pantalla seria pagar un viaje de mas.
    La regla es la misma que aplica el backend: coincidencia exacta sin
    distinguir mayusculas.
  */
  const vacantes = await withValidSession(() => listVacancies(businessId));

  const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const filtradas = vacantes.filter(
    (v) => (!city || igual(v.city, city)) && (!branch || igual(v.branch, branch)),
  );
  const filtrado = Boolean(city || branch);

  const abiertas = vacantes.reduce((sum, v) => sum + v.vacancyCount, 0);

  return (
    <PageContainer>
      <PageHeader
        title="Trabaja con nosotros"
        description="Las vacantes abiertas por ciudad y sede. Tus agentes se las cuentan a quien pregunte por empleo."
      />

      {vacantes.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          {abiertas} {abiertas === 1 ? "puesto abierto" : "puestos abiertos"} en{" "}
          {vacantes.length} {vacantes.length === 1 ? "vacante" : "vacantes"}
        </p>
      )}

      {vacantes.length > 0 && (
        <div className="mt-4">
          {/*
            La key remonta los selects cuando cambian los parametros: son no
            controlados, y tras un "Quitar filtros" (navegacion suave) React
            ignora el defaultValue nuevo y dejaria la seleccion vieja pintada.
          */}
          <VacancyFilters
            key={`${city ?? ""}|${branch ?? ""}`}
            vacancies={vacantes}
            city={city}
            branch={branch}
          />
        </div>
      )}

      <div className="mt-6">
        <VacancyManager
          businessId={businessId}
          vacancies={filtradas}
          filtrado={filtrado}
          puedeEditar={puedeEditar}
          puedeCrear={can(access, "POST_VACANTES")}
          puedeBorrar={can(access, "DELETE_VACANTES")}
        />
      </div>
    </PageContainer>
  );
}
