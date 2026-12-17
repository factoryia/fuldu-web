import { NextResponse } from "next/server";

import { alBackend } from "@/lib/al-backend";
import { comoParametros, desdeParametros } from "@/lib/identificacion-lucia";
import { getSession, getUser } from "@/lib/session";

/**
 * Entrega el diagnostico de identificacion en Lucia (Fase 1) al navegador, en CSV.
 *
 * Un handler y no un enlace directo al backend, como el registro y la
 * plantilla del catalogo: la sesion vive en una cookie httpOnly de este dominio
 * y el backend pide la cabecera Authorization.
 *
 * El negocio se comprueba contra la sesion (la reja de verdad esta en el
 * backend, que ademas exige IMPORT_PRODUCTOS). Los filtros pasan por
 * desdeParametros: solo los que existen, para no reenviar cualquier cosa que
 * llegue en la URL. Exportar no cambia ningun producto.
 */
export async function GET(request: Request) {
  const [user, session] = await Promise.all([getUser(), getSession()]);
  if (!user || !session) {
    return NextResponse.json({ error: "Sesion no iniciada" }, { status: 401 });
  }

  const pedido = new URL(request.url).searchParams;
  const businessId = pedido.get("businessId");
  if (!businessId || businessId !== user.businessId) {
    return NextResponse.json({ error: "No tiene acceso a este negocio" }, { status: 403 });
  }

  const filtros = comoParametros(desdeParametros(pedido));
  const base = process.env.BACKEND_URL ?? "http://localhost:8080";

  let respuesta: Response;
  try {
    respuesta = await alBackend(`${base}/api/businesses/${businessId}/products/lucia/identification/export?${filtros}`, {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "No se pudo contactar el servidor" }, { status: 503 });
  }

  if (!respuesta.ok) {
    // El backend explica por que (por ejemplo, demasiados productos): se reenvia su mensaje.
    const cuerpo = await respuesta.json().catch(() => null);
    const mensaje = cuerpo && typeof cuerpo.message === "string" ? cuerpo.message : "No se pudo exportar el diagnostico";
    return NextResponse.json({ error: mensaje }, { status: respuesta.status });
  }

  // Los bytes tal cual: el archivo empieza por el BOM que hace que Excel lea las tildes.
  return new NextResponse(await respuesta.arrayBuffer(), {
    headers: {
      "Content-Type": respuesta.headers.get("Content-Type") ?? "text/csv; charset=utf-8",
      "Content-Disposition":
        respuesta.headers.get("Content-Disposition") ?? 'attachment; filename="identificacion-en-lucia.csv"',
      "Cache-Control": "no-store",
    },
  });
}
