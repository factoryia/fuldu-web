"use client";

import { useCallback, useState } from "react";
import { Send, ShieldCheck, ShieldUser, UserCheck, UserPlus, UserX } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmarOperacion } from "@/components/superadmin/administradores/confirmar-operacion";
import { NuevoSuperAdmin } from "@/components/superadmin/administradores/nuevo-superadmin";
import { RelativeTime } from "@/components/relative-time";
import type { OperacionSuperAdmin } from "@/lib/actions/superadmins";
import { ESTADO_LABEL, ESTADO_TONO, operacionesDe } from "@/lib/superadmins";
import { toast } from "@/lib/toast";
import type { SuperAdmin, SuperAdminRoster } from "@/types";

/** Que dialogo esta abierto. Solo puede haber uno. */
type Abierto = { que: "crear" } | { que: OperacionSuperAdmin; cuenta: SuperAdmin } | null;

const AVISO_HECHO: Record<OperacionSuperAdmin, (c: SuperAdmin) => string> = {
  deactivate: (c) => `${c.name} ya no puede entrar. Sus sesiones abiertas dejaron de valer.`,
  reactivate: (c) => `Reactivada. ${c.name} recibira en ${c.email} un enlace para elegir contrasena nueva.`,
  invitation: (c) => `Invitacion nueva enviada a ${c.email}.`,
};

/**
 * Las cuentas de superadministrador.
 *
 * <h3>La pantalla no decide nada</h3>
 *
 * Lo que se ofrece en cada fila sale de {@link operacionesDe}, que dice lo
 * mismo que las reglas del backend: nadie se desactiva a si mismo, solo se
 * reactiva lo apagado, solo se reenvia una invitacion pendiente. Pero la regla
 * de verdad esta alli; si esta pantalla se equivocara, el backend diria que no
 * y el dialogo ensenaria su mensaje. No hay botones que solo sepan fallar.
 *
 * <h3>No hay borrar</h3>
 *
 * Una cuenta de superadministrador se desactiva, no se borra: lo que hizo -en
 * la plataforma y dentro de los negocios que atendio- tiene que seguir teniendo
 * a quien atribuirse.
 */
export function SuperAdminsManager({ roster }: { roster: SuperAdminRoster }) {
  const [abierto, setAbierto] = useState<Abierto>(null);

  const cerrar = useCallback(() => setAbierto(null), []);

  const alCrear = useCallback((correo: string) => {
    setAbierto(null);
    toast.success(`Cuenta creada. La invitacion salio hacia ${correo}.`);
  }, []);

  // El dialogo avisa una sola vez por operacion hecha (ver ConfirmarOperacion),
  // asi que puede cambiar de identidad con `abierto` sin repetir el aviso.
  const alTerminar = useCallback(() => {
    if (abierto && abierto.que !== "crear") toast.success(AVISO_HECHO[abierto.que](abierto.cuenta));
    setAbierto(null);
  }, [abierto]);

  const pedir = (que: OperacionSuperAdmin, cuenta: SuperAdmin) => setAbierto({ que, cuenta });

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <Alert variant="info" className="sm:max-w-2xl">
            Nadie puede desactivar su propia cuenta, y la plataforma siempre conserva al menos un
            superadministrador activo. Cada cambio pide tu contrasena y queda en el historial.
          </Alert>
          <Button className="shrink-0" onClick={() => setAbierto({ que: "crear" })}>
            <UserPlus aria-hidden />
            Nuevo superadministrador
          </Button>
        </div>

        {/* Movil, y tambien el ancho de una tableta: con la barra lateral, la tabla
            no cabe entera hasta xl y las acciones quedaban cortadas. */}
        <ul className="space-y-3 xl:hidden">
          {roster.items.map((cuenta) => (
            <li key={cuenta.id} className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <Cuenta cuenta={cuenta} />
                <Estado cuenta={cuenta} />
              </div>
              <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
                <DosPasos cuenta={cuenta} conEtiqueta /> · Ultimo acceso:{" "}
                <UltimoAcceso cuenta={cuenta} />
              </p>
              <div className="mt-3 flex flex-wrap justify-end gap-1">
                <Acciones cuenta={cuenta} ocupado={abierto !== null} onPedir={pedir} />
              </div>
            </li>
          ))}
        </ul>

        {/* Escritorio */}
        <div className="hidden overflow-hidden rounded-xl border border-border xl:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-left">
                <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Cuenta</th>
                <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Estado</th>
                <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Dos pasos</th>
                <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Ultimo acceso</th>
                <th scope="col" className="px-4 py-2.5">
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {roster.items.map((cuenta) => (
                <tr
                  key={cuenta.id}
                  className="border-b border-border last:border-0 hover:bg-muted/30"
                >
                  <td className="px-4 py-3">
                    <Cuenta cuenta={cuenta} />
                  </td>
                  <td className="px-4 py-3">
                    <Estado cuenta={cuenta} />
                  </td>
                  <td className="px-4 py-3">
                    <DosPasos cuenta={cuenta} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <UltimoAcceso cuenta={cuenta} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Acciones cuenta={cuenta} ocupado={abierto !== null} onPedir={pedir} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {abierto?.que === "crear" && (
        <NuevoSuperAdmin
          pideCodigo={roster.confirmationNeedsCode}
          onCerrar={cerrar}
          onCreado={alCrear}
        />
      )}

      {abierto && abierto.que !== "crear" && (
        <ConfirmarOperacion
          key={`${abierto.que}-${abierto.cuenta.id}`}
          operacion={abierto.que}
          cuenta={abierto.cuenta}
          pideCodigo={roster.confirmationNeedsCode}
          onCerrar={cerrar}
          onHecho={alTerminar}
        />
      )}
    </>
  );
}

function Cuenta({ cuenta }: { cuenta: SuperAdmin }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-2 font-medium">
        <ShieldUser className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className={cuenta.enabled ? "truncate" : "truncate text-muted-foreground"}>
          {cuenta.name}
        </span>
        {cuenta.self && <Badge variant="neutral">Tu</Badge>}
      </p>
      <p className="mt-0.5 truncate text-xs text-muted-foreground">{cuenta.email}</p>
    </div>
  );
}

function Estado({ cuenta }: { cuenta: SuperAdmin }) {
  return (
    <Badge variant={ESTADO_TONO[cuenta.status]} className="whitespace-nowrap">
      {ESTADO_LABEL[cuenta.status]}
    </Badge>
  );
}

/**
 * La verificacion en dos pasos. En la tabla la columna ya dice de que se habla;
 * en la tarjeta no hay cabecera, y un "Activa" suelto se leeria como el estado
 * de la cuenta.
 */
function DosPasos({ cuenta, conEtiqueta = false }: { cuenta: SuperAdmin; conEtiqueta?: boolean }) {
  const prefijo = conEtiqueta ? "Dos pasos: " : "";
  return cuenta.secondFactor ? (
    <span className="inline-flex items-center gap-1.5">
      <ShieldCheck className="size-3.5 text-[var(--success)]" aria-hidden />
      {prefijo}
      {conEtiqueta ? "activa" : "Activa"}
    </span>
  ) : (
    <span className="text-muted-foreground">
      {prefijo}
      {conEtiqueta ? "sin activar" : "Sin activar"}
    </span>
  );
}

/** Con RelativeTime: "hace 4 minutos" en el servidor puede ser "hace 5" al hidratar. */
function UltimoAcceso({ cuenta }: { cuenta: SuperAdmin }) {
  return cuenta.lastLoginAt ? <RelativeTime iso={cuenta.lastLoginAt} /> : <>Nunca</>;
}

function Acciones({
  cuenta,
  ocupado,
  onPedir,
}: {
  cuenta: SuperAdmin;
  ocupado: boolean;
  onPedir: (que: OperacionSuperAdmin, cuenta: SuperAdmin) => void;
}) {
  const puede = operacionesDe(cuenta);

  return (
    <>
      {puede.reenviar && (
        <Button
          variant="ghost"
          size="sm"
          disabled={ocupado}
          onClick={() => onPedir("invitation", cuenta)}
        >
          <Send aria-hidden />
          Reenviar invitacion
        </Button>
      )}
      {puede.desactivar && (
        <Button
          variant="ghost"
          size="sm"
          disabled={ocupado}
          aria-label={`Desactivar a ${cuenta.name}`}
          onClick={() => onPedir("deactivate", cuenta)}
        >
          <UserX aria-hidden />
          Desactivar
        </Button>
      )}
      {puede.reactivar && (
        <Button
          variant="ghost"
          size="sm"
          disabled={ocupado}
          aria-label={`Reactivar a ${cuenta.name}`}
          onClick={() => onPedir("reactivate", cuenta)}
        >
          <UserCheck aria-hidden />
          Reactivar
        </Button>
      )}
      {cuenta.self && (
        <span className="px-2 text-xs text-muted-foreground">Tu cuenta</span>
      )}
    </>
  );
}
