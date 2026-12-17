import { MapPin } from "lucide-react";

import { BackendError, listBranches } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { SedesManager } from "@/components/sedes/sedes-manager";
import type { Branch } from "@/types";

export const metadata = { title: "Sedes" };

export default async function SedesPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={MapPin}
            title="Sin negocio asignado"
            description="Las sedes pertenecen a un negocio, y tu usuario no pertenece a ninguno."
          />
        </div>
      </PageContainer>
    );
  }

  await requirePage("GET_SEDES");

  const businessId = user.businessId;

  if (!(await businessHasModule(businessId, "BRANCHES"))) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={MapPin}
            title="Este negocio no tiene sedes cargadas"
            description="Activalo en Ajustes → Perfil si tienes más de un local."
          />
        </div>
      </PageContainer>
    );
  }

  /*
    Escribir es de quien administra (el mismo permiso que eventos y reservas:
    cambia lo que el agente dice en nombre del negocio). Ver no: un asesor
    tambien necesita saber que sede atiende Riomar mientras contesta.
  */
  const access = await getAccess();
  const puedeEditar = can(access, "PUT_SEDES");

  let sedes: Branch[] | null = null;
  let motivo: string | null = null;
  try {
    sedes = await withValidSession(() => listBranches(businessId));
  } catch (e) {
    // Un asesor puede no tener acceso de lectura: se dice con calma en vez de
    // reventar la pantalla en el error boundary.
    if (e instanceof BackendError && e.status === 403) {
      return (
        <PageContainer>
          <div className="mx-auto max-w-md">
            <EmptyState
              icon={MapPin}
              title="Sin permiso para ver las sedes"
              description="El agente igual le dice al cliente qué sede le queda cerca."
            />
          </div>
        </PageContainer>
      );
    }
    motivo = e instanceof BackendError ? e.message : null;
  }

  return (
    <PageContainer>
      <PageHeader
        title="Sedes"
        description="Tus locales por ciudad, con dirección y barrios que atiende. El agente le dice al cliente cuál le queda cerca."
      />

      <div className="mt-6">
        {sedes ? (
          <SedesManager
            businessId={businessId}
            sedes={sedes}
            puedeEditar={puedeEditar}
            puedeCrear={can(access, "POST_SEDES")}
            puedeBorrar={can(access, "DELETE_SEDES")}
            puedeImportar={can(access, "IMPORT_SEDES")}
          />
        ) : (
          <Alert variant="error">{motivo ?? "No se pudieron cargar las sedes."}</Alert>
        )}
      </div>
    </PageContainer>
  );
}
