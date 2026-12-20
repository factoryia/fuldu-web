import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import { ROL_AYUDA, ROL_LABEL } from "@/lib/roles";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { AgentToggle } from "@/components/equipo/agent-toggle";
import { CargoSelect } from "@/components/equipo/cargo-select";
import { NumerosSelect } from "@/components/equipo/numeros-select";
import { PackSelect } from "@/components/equipo/pack-select";
import type { InboxChannel, PermissionPack, TeamMember } from "@/types";

export function MemberRow({
  member,
  businessId,
  currentUserId,
  canManage,
  puedeQuitarAcceso = canManage,
  puedeDarAcceso = canManage,
  packs,
  extra,
  canales = [],
  ve = [],
  accion,
}: {
  member: TeamMember;
  businessId: string;
  currentUserId: string;
  /** PUT_EQUIPO: cambiar cargo y paquete. */
  canManage: boolean;
  /** DELETE_EQUIPO: quitarle el acceso (permisos v2). Sin pasarlo, lo mismo que canManage. */
  puedeQuitarAcceso?: boolean;
  /** POST_EQUIPO: devolverle el acceso, como invitarlo de nuevo. */
  puedeDarAcceso?: boolean;
  packs: PermissionPack[];
  /**
   * Una linea mas bajo el correo.
   *
   * La usa la ficha de plataforma para decir desde cuando tiene acceso cada
   * persona: es un dato que a soporte le sirve para cruzar con lo que cuenta el
   * cliente ("le dimos acceso en marzo") y que en la pantalla del dueno no
   * aporta nada. Un hueco opcional evita escribir una segunda fila igual que
   * esta solo por un campo.
   */
  extra?: ReactNode;
  /**
   * Los numeros del negocio. Con dos o mas, se puede elegir cuales ve esta
   * persona en la bandeja (Urbrands, 9 nov 2026).
   */
  canales?: InboxChannel[];
  /** Los que ve hoy; vacio = todos. */
  ve?: string[];
  /** Un boton mas al final de la fila. */
  accion?: ReactNode;
}) {
  const soyYo = member.id === currentUserId;
  const esDueno = member.role === "BUSINESS_OWNER";
  const cargo = member.jobTitle?.trim();
  const etiqueta = esDueno ? ROL_LABEL.BUSINESS_OWNER : cargo || ROL_LABEL.AGENT;
  const ayuda = member.role === "SUPER_ADMIN" ? null : ROL_AYUDA[member.role];

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3.5">
      <span className={cn(!member.enabled && "opacity-60")}>
        <Avatar name={member.name} size={40} />
      </span>

      <div className={cn("min-w-48 flex-1", !member.enabled && "opacity-70")}>
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium">{member.name}</p>
          <Badge variant="neutral">{etiqueta}</Badge>
          {soyYo && <span className="text-xs text-muted-foreground">Tu</span>}
          {!member.enabled && <Badge variant="danger">Sin acceso</Badge>}
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{member.email}</p>
        {extra && <div className="mt-0.5 truncate text-xs text-subtle">{extra}</div>}
        {ayuda && (
          <p className="mt-1 hidden truncate text-xs text-subtle sm:block">
            {esDueno ? ayuda : member.packName ? `Paquete ${member.packName}` : ayuda}
          </p>
        )}
      </div>

      {(canManage || puedeQuitarAcceso || puedeDarAcceso) && !esDueno && (
        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <>
              <CargoSelect businessId={businessId} userId={member.id} value={member.jobTitle ?? ""} />
              <PackSelect
                businessId={businessId}
                userId={member.id}
                value={member.packId}
                packs={packs}
              />
              {canales.length >= 2 && (
                <NumerosSelect
                  businessId={businessId}
                  userId={member.id}
                  nombre={member.name}
                  canales={canales}
                  ve={ve}
                />
              )}
            </>
          )}
          {!soyYo && (member.enabled ? puedeQuitarAcceso : puedeDarAcceso) && (
            <AgentToggle businessId={businessId} userId={member.id} enabled={member.enabled} />
          )}
          {accion}
        </div>
      )}
    </li>
  );
}
