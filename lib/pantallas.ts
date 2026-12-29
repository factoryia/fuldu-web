import { can, hasPermission, type Access, type Permission } from "@/lib/permissions";
import type { Role } from "@/types";

/**
 * Que permiso abre cada pantalla que agrupa varias secciones (permisos v2).
 *
 * Un solo sitio para lo que leen el rail, el menu del celular, el menu de la
 * cuenta y las propias paginas: si cada uno decidiera por su cuenta, bastaria
 * con cambiar uno para que el menu ofreciera una pantalla que despues manda a
 * /sin-acceso. El backend no lee esto: cierra cada endpoint con su permiso.
 */

/** Tienda (/admin) y Sitios: entra quien consulta al menos una de sus secciones. */
export const TIENDA_GET = [
  "GET_PRODUCTOS",
  "GET_COLECCIONES",
  "GET_PRIORIDADES",
  "GET_PROMOCIONES",
  "GET_CONDICIONES_COMERCIALES",
  "GET_INVENTARIO",
  "GET_UBICACIONES",
  "GET_PEDIDOS",
  "GET_CLIENTES",
  "GET_VENTAS",
  "GET_ENVIOS",
  "GET_PAGOS",
  "GET_CONFIG_TIENDA",
  "GET_SITIOS",
  "GET_DOMINIOS",
] as const satisfies readonly Permission[];

/** Abastecimiento: cada una de sus tres pantallas. */
export const ABASTECIMIENTO_GET = [
  "GET_ABASTECIMIENTO",
  "GET_PEDIDOS_ABASTECIMIENTO",
  "GET_LIMITES_STOCK",
] as const satisfies readonly Permission[];

/** Vencimientos y listas de la flota: la ficha de un conductor son datos personales, por eso el permiso va aparte. */
export const FICHAS_DE_FLOTA_GET = ["GET_VEHICULOS", "GET_CONDUCTORES"] as const satisfies readonly Permission[];

/** Un servicio lo abre quien programa, o su conductor. */
export const SERVICIO_GET = ["GET_PROGRAMACION", "GET_MIS_SERVICIOS"] as const satisfies readonly Permission[];
export const SERVICIO_PUT = ["PUT_PROGRAMACION", "PUT_MIS_SERVICIOS"] as const satisfies readonly Permission[];

/** Flota entera: lo comercial (clientes, contratos y requisitos) y los servicios tienen los suyos. */
export const FLOTA_GET = [...FICHAS_DE_FLOTA_GET, "GET_CONTRATOS", ...SERVICIO_GET] as const satisfies readonly Permission[];

/** Que partes de la flota ve: de aqui salen sus pestanas. */
export function verFlota(acceso: Access) {
  return {
    vehiculos: can(acceso, "GET_VEHICULOS"),
    conductores: can(acceso, "GET_CONDUCTORES"),
    contratos: can(acceso, "GET_CONTRATOS"),
    programacion: can(acceso, "GET_PROGRAMACION"),
    // Quien ve los de todos no necesita su agenda.
    misServicios: can(acceso, "GET_MIS_SERVICIOS") && !can(acceso, "GET_PROGRAMACION"),
  };
}

/**
 * Cada pantalla de Ajustes y lo que la abre.
 *
 * "TODOS": la de cada persona (seguridad de su cuenta). "DUENO": la que no se
 * puede dar con un paquete (el registro de actividad).
 */
export const AJUSTES: Record<string, readonly Permission[] | "TODOS" | "DUENO"> = {
  "/ajustes": ["GET_NEGOCIO"],
  "/ajustes/planes": ["GET_FACTURACION"],
  "/ajustes/saldo": ["GET_FACTURACION"],
  "/ajustes/apariencia": ["GET_NEGOCIO"],
  "/ajustes/seguridad": "TODOS",
  "/ajustes/cuentas": ["GET_CANALES"],
  "/ajustes/complementos": ["GET_INTEGRACIONES", "GET_CANALES"],
  "/ajustes/mcp": ["GET_LLAVES_API"],
  "/ajustes/llaves": ["GET_LLAVES_API"],
  "/ajustes/tratamiento-de-datos": ["GET_TRATAMIENTO_DATOS"],
  "/ajustes/correos-enviados": ["GET_CORREOS_ENVIADOS"],
  "/ajustes/correos-pqrs": ["GET_CORREOS_PQRS"],
  "/ajustes/conversaciones": ["GET_AJUSTES_CONVERSACIONES"],
  "/ajustes/aprendizaje": ["GET_APRENDIZAJE_VOZ"],
  "/ajustes/asistente": ["GET_ASISTENTE_CANALES", "GET_ASISTENTE_AJUSTES"],
  "/ajustes/avisos": ["GET_AVISOS"],
  "/ajustes/modelo": ["GET_MODELO_IA"],
  "/ajustes/registro": "DUENO",
  "/ajustes/soporte": ["GET_SOPORTE"],
};

/** Si alguien con este rol y estos permisos puede abrir esta pantalla de Ajustes. */
export function puedeVerAjuste(
  role: Role | null | undefined,
  permissions: readonly string[] | undefined,
  ruta: string,
): boolean {
  const regla = AJUSTES[ruta];
  if (!role || regla === undefined) return false;
  if (regla === "TODOS") return true;
  if (regla === "DUENO") return role !== "AGENT";
  return regla.some((p) => hasPermission(role, permissions, p));
}

/**
 * La primera pantalla de Ajustes del negocio que puede abrir, o null si no
 * puede ninguna (la de seguridad de su cuenta no cuenta: no es del negocio).
 */
export function primerAjuste(role: Role | null | undefined, permissions: readonly string[] | undefined) {
  return (
    Object.keys(AJUSTES).find(
      (ruta) => AJUSTES[ruta] !== "TODOS" && puedeVerAjuste(role, permissions, ruta),
    ) ?? null
  );
}

/** Si puede alguna de estas. */
export function puedeAlguno(
  role: Role | null | undefined,
  permissions: readonly string[] | undefined,
  algunos: readonly Permission[],
) {
  return algunos.some((p) => hasPermission(role, permissions, p));
}
