import type { Role } from "@/types";

/**
 * Los dos papeles de un negocio.
 *
 * El dueno puede todo y no usa paquete. Un asesor entra con un pack: eso es
 * lo que abre o cierra pantallas y acciones. El cargo (contadora, ventas)
 * solo dice de que se ocupa.
 */
export const ROL_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Super administrador",
  BUSINESS_OWNER: "Dueno",
  AGENT: "Asesor",
};

export const ROL_AYUDA: Record<Exclude<Role, "SUPER_ADMIN">, string> = {
  BUSINESS_OWNER:
    "Puede todo. Crea paquetes de permiso y los asigna a cada asesor.",
  AGENT: "Atiende la bandeja. Lo demas depende del paquete que le asignaron.",
};

/**
 * Cargos de un asesor.
 *
 * El permiso es el mismo (asesor). El cargo dice de que se ocupa en el
 * negocio: una contadora y alguien de ventas entran igual a la bandeja.
 */
export const CARGOS = ["Asesor", "Contadora", "Ventas", "Recepcion", "Soporte"] as const;
