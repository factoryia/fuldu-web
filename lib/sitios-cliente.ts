import type { SiteFragment, SiteMessage, SiteProject, SiteSandbox } from "@/types";

/**
 * Lo que el navegador pide a las rutas de /api/sitios (ver lib/sitios-rutas).
 *
 * Nunca lanza: devuelve { ok: false, message } con un texto para mostrar. Una
 * respuesta que no es JSON (el proxy mando a /login porque la sesion murio)
 * tambien cuenta como fallo, no como un SyntaxError suelto.
 */
export type Resultado<T> = ({ ok: true } & T) | { ok: false; status: number; message: string };

async function pedir<T>(url: string, init?: RequestInit): Promise<Resultado<T>> {
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", ...init });
  } catch {
    return { ok: false, status: 0, message: "Sin conexión. Se reintenta solo." };
  }
  let cuerpo: { ok?: boolean; message?: string } & Record<string, unknown>;
  try {
    cuerpo = await res.json();
  } catch {
    return { ok: false, status: res.status, message: "La sesión venció. Recarga la página." };
  }
  if (!res.ok || cuerpo.ok === false) {
    return { ok: false, status: res.status, message: cuerpo.message ?? "No se pudo cargar." };
  }
  return cuerpo as { ok: true } & T;
}

export function cargarProyecto(projectId: string) {
  return pedir<{ project: SiteProject; messages: SiteMessage[] }>(
    `/api/sitios/proyectos/${encodeURIComponent(projectId)}`,
  );
}

export function cargarFragmento(fragmentId: string) {
  return pedir<{ fragment: SiteFragment }>(`/api/sitios/fragmentos/${encodeURIComponent(fragmentId)}`);
}

export function revivirSandbox(fragmentId: string) {
  return pedir<SiteSandbox>(`/api/sitios/fragmentos/${encodeURIComponent(fragmentId)}/sandbox`, {
    method: "POST",
  });
}
