import { NextResponse, type NextRequest } from "next/server";

import { logout } from "@/lib/api";
import { origenDe } from "@/lib/oauth";
import { getSession, SESSION_COOKIE } from "@/lib/session";

/**
 * Cierra la sesion y devuelve al login.
 *
 * Existe como Route Handler porque Next.js solo permite modificar cookies
 * desde aqui o desde una Server Action: un Server Component que intente
 * borrarlas falla con "Cookies can only be modified in a Server Action or
 * Route Handler".
 *
 * - GET es la salida de emergencia de `withValidSession` ante un 401: las
 *   paginas que detectan una sesion huerfana mandan aqui.
 * - POST es el boton de "Cerrar sesion" (`LogoutButton`). Antes era una Server
 *   Action, y una Server Action se busca por un id que cambia con cada
 *   despliegue: quien tenia la pestana abierta desde antes pulsaba "Cerrar
 *   sesion", el servidor ya no encontraba la accion y salia la pantalla de
 *   "Algo salio mal" (26 de octubre de 2026). Un formulario a una ruta fija no
 *   depende del despliegue.
 *
 * En los dos casos tambien retira el token: la sesion no siempre esta muerta
 * (cuenta desactivada, sesion revocada) y el JWT seguiria firmando doce horas mas.
 */
export async function GET(request: NextRequest) {
  return cerrar(request, request.nextUrl.searchParams.get("motivo"), 307);
}

/**
 * El boton de cerrar sesion. Responde 303 para que el navegador siga al login
 * con un GET y no reenvie el POST.
 */
export async function POST(request: NextRequest) {
  return cerrar(request, "cerrada", 303);
}

async function cerrar(request: NextRequest, motivo: string | null, estado: 303 | 307) {
  // Mejor esfuerzo: si el token ya no vale, el backend contesta 401 y no hay
  // nada que retirar. La cookie se borra en cualquier caso —quedarse dentro
  // porque el servidor no responde seria el peor de los finales.
  if (await getSession()) {
    try {
      await logout();
    } catch {
      /* la cookie se borra igual */
    }
  }

  // El origen sale de las cabeceras del proxy, no de request.nextUrl: detras
  // del balanceador el servidor escucha en 0.0.0.0:3000 y nextUrl trae eso, y
  // el boton mandaba a https://0.0.0.0:3000/login (28 de octubre de 2026).
  const url = new URL("/login", origenDe(request));
  url.search = motivo ? `?sesion=${encodeURIComponent(motivo)}` : "";

  const response = NextResponse.redirect(url, estado);
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
