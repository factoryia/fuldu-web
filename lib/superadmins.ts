import type { SuperAdmin, SuperAdminAction, SuperAdminActivity, SuperAdminStatus } from "@/types";

/**
 * Como se dicen las cosas de las cuentas de superadministrador.
 *
 * Aparte de los componentes para que la tabla, los dialogos y el historial
 * digan lo mismo con las mismas palabras, y para poder probarlo sin pintar nada.
 */

export const ESTADO_LABEL: Record<SuperAdminStatus, string> = {
  ACTIVE: "Activa",
  INVITED: "Invitacion pendiente",
  INVITATION_EXPIRED: "Invitacion vencida",
  DISABLED: "Desactivada",
};

export const ESTADO_TONO: Record<SuperAdminStatus, "success" | "warning" | "danger" | "neutral"> = {
  ACTIVE: "success",
  INVITED: "neutral",
  INVITATION_EXPIRED: "warning",
  DISABLED: "danger",
};

export const ACCION_LABEL: Record<SuperAdminAction, string> = {
  SUPER_ADMIN_CREATED: "Creo una cuenta",
  SUPER_ADMIN_DEACTIVATED: "Desactivo una cuenta",
  SUPER_ADMIN_REACTIVATED: "Reactivo una cuenta",
  SUPER_ADMIN_INVITATION_RESENT: "Reenvio una invitacion",
  SUPER_ADMIN_CHANGE_REJECTED: "Intento rechazado",
  SUPER_ADMIN_ACCESS_DENIED: "Acceso negado",
};

/** Como se ofrece cada accion para filtrar el historial: en plural, como una clase de hechos. */
export const FILTRO_LABEL: Record<SuperAdminAction, string> = {
  SUPER_ADMIN_CREATED: "Altas",
  SUPER_ADMIN_DEACTIVATED: "Desactivaciones",
  SUPER_ADMIN_REACTIVATED: "Reactivaciones",
  SUPER_ADMIN_INVITATION_RESENT: "Invitaciones reenviadas",
  SUPER_ADMIN_CHANGE_REJECTED: "Intentos rechazados",
  SUPER_ADMIN_ACCESS_DENIED: "Accesos negados",
};

/** Las acciones del historial, en el orden en que se ofrecen: primero lo que cambia algo. */
export const ACCIONES: SuperAdminAction[] = [
  "SUPER_ADMIN_CREATED",
  "SUPER_ADMIN_DEACTIVATED",
  "SUPER_ADMIN_REACTIVATED",
  "SUPER_ADMIN_INVITATION_RESENT",
  "SUPER_ADMIN_CHANGE_REJECTED",
  "SUPER_ADMIN_ACCESS_DENIED",
];

/**
 * Si un texto de la URL es una de esas acciones.
 *
 * La URL la escribe cualquiera. Lo que no sea una de ellas se ignora en vez de
 * mandarlo al backend, que contestaria un 400 y tumbaria la pantalla entera por
 * un filtro.
 */
export function esAccionDelHistorial(valor: string | null | undefined): valor is SuperAdminAction {
  return valor != null && (ACCIONES as string[]).includes(valor);
}

/**
 * Si el hecho es de los que hay que mirar dos veces: un intento que no paso, o
 * alguien sin el rol llamando a esta API. Se pintan distinto para que no se
 * pierdan entre las altas y las bajas normales.
 */
export function esAlerta(accion: SuperAdminAction): boolean {
  return accion === "SUPER_ADMIN_CHANGE_REJECTED" || accion === "SUPER_ADMIN_ACCESS_DENIED";
}

/** Quien hizo el hecho, como lo lee una persona. */
export function quienLoHizo(evento: SuperAdminActivity): string {
  if (evento.actorType === "SISTEMA" && evento.actorRef === "arranque") return "Arranque inicial";
  return evento.actorName || evento.actorEmail || "Origen no identificado";
}

/** Que se puede hacer con una cuenta desde esta pantalla. El backend decide igual; esto es la vista. */
export function operacionesDe(cuenta: SuperAdmin): {
  desactivar: boolean;
  reactivar: boolean;
  reenviar: boolean;
} {
  return {
    // Nadie se desactiva a si mismo: el backend lo rechaza, y ofrecerlo seria
    // un boton que solo sabe fallar.
    desactivar: cuenta.enabled && !cuenta.self,
    reactivar: !cuenta.enabled,
    reenviar:
      cuenta.enabled && (cuenta.status === "INVITED" || cuenta.status === "INVITATION_EXPIRED"),
  };
}
