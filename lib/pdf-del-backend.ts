import { NextResponse } from "next/server";

import { alBackend } from "@/lib/al-backend";
import { getSession, getUser } from "@/lib/session";

/**
 * Un PDF de la flota. Como las otras descargas: la sesion vive en una cookie de este dominio y el backend pide la
 * cabecera. El negocio es el de la sesion; el permiso lo mira el backend.
 *
 * @param ruta despues de /flota/, con sus partes ya escapadas
 */
export async function pdfDeFlota(ruta: string) {
  const [user, session] = await Promise.all([getUser(), getSession()]);
  if (!user?.businessId || !session) return NextResponse.json({ error: "Sesion no iniciada" }, { status: 401 });

  const base = process.env.BACKEND_URL ?? "http://localhost:8080";
  let respuesta: Response;
  try {
    respuesta = await alBackend(`${base}/api/businesses/${user.businessId}/flota/${ruta}`, {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "No se pudo contactar el servidor" }, { status: 503 });
  }
  if (!respuesta.ok) return NextResponse.json({ error: "No se pudo abrir el PDF" }, { status: respuesta.status });
  return new NextResponse(await respuesta.arrayBuffer(), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": respuesta.headers.get("Content-Disposition") ?? "inline",
      "Cache-Control": "no-store",
    },
  });
}
