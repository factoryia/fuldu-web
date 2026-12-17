import { redirect } from "next/navigation";
import { Users } from "lucide-react";

import { BackendError, getNumerosDelEquipo, getPackPermissions, listChannels, listPacks, listTeam } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AddAgentForm } from "@/components/equipo/add-agent-form";
import { MemberRow } from "@/components/equipo/member-row";
import { PackList } from "@/components/equipo/pack-list";
import type { PackPermissions } from "@/types";

export const metadata = { title: "Equipo" };

export default async function TeamPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Users}
          title="Sin equipo asignado"
          description="Tu usuario no pertenece a ningun negocio. El equipo es el conjunto de asesores de cada empresa."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_EQUIPO");

  const businessId = user.businessId;
  const access = await getAccess();
  // Cada cosa con su permiso (permisos v2): invitar, cambiar a alguien de cargo o
  // de paquete, quitarle el acceso, y ver o armar paquetes.
  const puedeInvitar = can(access, "POST_EQUIPO");
  const canManage = can(access, "PUT_EQUIPO");
  const puedeQuitar = can(access, "DELETE_EQUIPO");
  const verPaquetes = can(access, "GET_PAQUETES");
  // Un asesor no da lo que no tiene: el formulario no le ofrece casillas de mas.
  const limite = access.role === "AGENT" ? access.permissions : null;
  const team = await withValidSession(() => listTeam(businessId));
  let packs: Awaited<ReturnType<typeof listPacks>> = [];
  // Lo que un paquete puede dar aqui, segun los modulos encendidos de este
  // negocio: lo arma el backend, que valida contra lo mismo al guardar. Si no
  // se puede leer, el formulario ofrece todo (null).
  let disponibles: PackPermissions | null = null;
  if (puedeInvitar || canManage || verPaquetes) {
    try {
      packs = await listPacks(businessId);
    } catch (e) {
      if (e instanceof BackendError && e.status === 401) {
        redirect("/logout?motivo=expirada");
      }
      /* sin packs se puede seguir: el alta de asesores se ofrece despues */
    }
    if (verPaquetes) disponibles = await getPackPermissions(businessId).catch(() => null);
  }
  const asesores = team.filter((m) => m.role === "AGENT").length;
  // Con dos o mas numeros, quien administra el equipo elige cuales ve cada
  // persona en la bandeja. Sin poder leerlos, la fila sale sin ese selector.
  const canales = canManage ? await listChannels(businessId).catch(() => []) : [];
  const numeros =
    canales.length >= 2 ? await getNumerosDelEquipo(businessId).catch(() => ({}) as Record<string, string[]>) : {};

  return (
    <PageContainer>
      <PageHeader
        title="Equipo"
        description="El cargo dice de que se ocupa cada uno. El paquete dice que puede hacer."
        action={
          puedeInvitar ? <AddAgentForm businessId={businessId} packs={packs} /> : undefined
        }
      />

      {verPaquetes && (
        <div className="mb-8">
          <PackList
            businessId={businessId}
            packs={packs}
            disponibles={disponibles}
            puedeCrear={can(access, "POST_PAQUETES")}
            puedeEditar={can(access, "PUT_PAQUETES")}
            puedeBorrar={can(access, "DELETE_PAQUETES")}
            limite={limite}
          />
        </div>
      )}

      <h2 className="mb-3 text-sm font-medium">Integrantes</h2>
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {team.map((m) => (
          <MemberRow
            key={m.id}
            member={m}
            businessId={businessId}
            currentUserId={user.userId}
            canManage={canManage}
            puedeQuitarAcceso={puedeQuitar}
            puedeDarAcceso={puedeInvitar}
            packs={packs}
            canales={canales}
            ve={numeros[m.id] ?? []}
          />
        ))}
      </ul>

      {puedeInvitar && asesores === 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          Todavia no hay asesores. Invita a quien atienda y elige el paquete:
          Asesor para la bandeja, Administrador para configurar como tu.
        </p>
      )}
    </PageContainer>
  );
}
