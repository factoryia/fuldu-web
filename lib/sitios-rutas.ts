import "server-only";

import { NextResponse } from "next/server";

import { BackendError } from "@/lib/api";
import { mensajeDeError } from "@/lib/sitios";
import { getUser } from "@/lib/session";

/**
 * Lo comun a las rutas que el navegador consulta en Sitios.
 *
 * Por que rutas y no acciones de servidor: la vista del proyecto pregunta cada
 * 5 s. Las acciones llevan un id por build -una pestana abierta durante un
 * despliegue empieza a fallar con "was not found on the server"- y Next las
 * pone en fila: revivir un sandbox (~30 s) dejaria el chat congelado. Una ruta
 * GET no tiene ninguno de los dos problemas. Las escrituras (crear, pedir un
 * cambio, borrar) siguen siendo acciones, como en Sedes.
 *
 * El negocio sale de la sesion, no de la URL: nadie puede pedir el de otro
 * cambiando un parametro (y el backend lo comprueba otra vez).
 */
export async function negocioDeLaSesion(): Promise<string | NextResponse> {
  const user = await getUser();
  if (!user) return NextResponse.json({ ok: false, message: "Sesión no iniciada" }, { status: 401 });
  if (!user.businessId) {
    return NextResponse.json({ ok: false, message: "Tu usuario no pertenece a un negocio" }, { status: 403 });
  }
  return user.businessId;
}

export function respuestaDeError(e: unknown, porDefecto: string) {
  if (e instanceof BackendError) {
    return NextResponse.json(
      { ok: false, code: e.code, message: mensajeDeError(e.status, e.code, e.message) },
      { status: e.status, headers: { "Cache-Control": "no-store" } },
    );
  }
  return NextResponse.json({ ok: false, message: porDefecto }, { status: 502 });
}

export function respuesta<T extends object>(cuerpo: T) {
  return NextResponse.json({ ok: true, ...cuerpo }, { headers: { "Cache-Control": "no-store" } });
}
