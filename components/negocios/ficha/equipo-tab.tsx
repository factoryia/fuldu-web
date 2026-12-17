import { Users } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { MemberRow } from "@/components/equipo/member-row";
import { Fecha } from "@/components/negocios/ficha/dato";
import type { TeamMember } from "@/types";

/**
 * Quien tiene acceso al negocio, en modo lectura.
 *
 * Se reutiliza {@link MemberRow} con `canManage` en falso, que es justo lo que
 * ese componente ya sabe hacer: pinta el nombre, el correo, el rol y si tiene
 * acceso, y no pinta ninguno de los controles de administracion. No hacia falta
 * una segunda fila para lo mismo; lo unico que se le anadio fue el hueco
 * `extra`, donde va desde cuando tiene acceso cada persona.
 *
 * <b>Y en lectura se queda.</b> Cambiar el paquete de un asesor o desactivarle
 * la cuenta desde el panel de plataforma seria administrar el equipo de otro:
 * eso lo hace el dueno desde su pantalla de Equipo, que es quien responde por
 * quien entra a su negocio.
 *
 * <b>De lo que devuelve la API.</b> El endpoint del equipo manda id, nombre,
 * correo, rol, cargo, si tiene acceso y desde cuando. Nada mas: ni contrasena,
 * ni hash, ni token. Aunque este componente quisiera pintarlos no podria,
 * porque no viajan.
 */
export function EquipoTab({
  businessId,
  equipo,
}: {
  businessId: string;
  equipo: TeamMember[];
}) {
  if (equipo.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card">
        <EmptyState
          icon={Users}
          title="Sin nadie con acceso"
          description="Este negocio no tiene ninguna cuenta asociada. Nadie puede entrar a su panel."
        />
      </div>
    );
  }

  const asesores = equipo.filter((m) => m.role === "AGENT").length;
  const sinAcceso = equipo.filter((m) => !m.enabled).length;

  return (
    <div className="space-y-3">
      <p className="px-1 text-xs text-muted-foreground">
        {equipo.length} {equipo.length === 1 ? "persona" : "personas"} · {asesores}{" "}
        {asesores === 1 ? "asesor" : "asesores"}
        {sinAcceso > 0 && ` · ${sinAcceso} sin acceso`}
      </p>

      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {equipo.map((m) => (
          <MemberRow
            key={m.id}
            member={m}
            businessId={businessId}
            /* Vacio a proposito: el super admin no es del equipo de este
               negocio, asi que ninguna fila es "Tu". */
            currentUserId=""
            canManage={false}
            packs={[]}
            extra={
              <>
                Con acceso desde <Fecha iso={m.createdAt} />
              </>
            }
          />
        ))}
      </ul>

      <p className="px-1 text-xs text-subtle">
        El cargo y los permisos de cada persona los administra el dueno desde su
        pantalla de Equipo.
      </p>
    </div>
  );
}
