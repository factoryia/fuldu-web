import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";

import { getMe } from "@/lib/api";
import {
  PERMISSIONS,
  canAny,
  type Access,
  type Permission,
} from "@/lib/permissions";
import { getUser } from "@/lib/session";

function known(raw: readonly string[] | undefined): Permission[] {
  if (!raw) return [];
  return raw.filter((p): p is Permission =>
    (PERMISSIONS as readonly string[]).includes(p),
  );
}

/**
 * Permisos de quien esta dentro, leidos ahora del servidor.
 *
 * El dueno no consulta nada: puede todo. El asesor pregunta /api/auth/me
 * porque el pack puede haber cambiado desde que arranco sesion. Lo que dice
 * el servidor es lo que vale: un paquete vacio es "nada", y si no se pudo
 * leer tampoco se inventa nada (antes se le ponia el baseline, y la pantalla
 * ofrecia lo que el backend despues negaba).
 */
export const getAccess = cache(async (): Promise<Access> => {
  const user = await getUser();
  if (!user) return { role: null, permissions: [] };
  if (user.role !== "AGENT") {
    return { role: user.role, permissions: [] };
  }
  try {
    const me = await getMe();
    return { role: user.role, permissions: known(me.permissions) };
  } catch {
    return { role: user.role, permissions: [] };
  }
});

/**
 * La puerta de una pantalla: sin ninguno de estos permisos, a /sin-acceso.
 *
 * Va en la pagina (o en el layout de un grupo de paginas, como /admin), no solo
 * en el menu: esconder el enlace no impide teclear la URL. El backend cierra
 * igual cada endpoint con su permiso (`ModuleGuard.exigir`); esto
 * evita pintar una pantalla a medias con sus 403.
 */
export async function requirePage(...algunoDe: [Permission, ...Permission[]]) {
  const access = await getAccess();
  if (!canAny(access, ...algunoDe)) redirect("/sin-acceso");
  return access;
}
