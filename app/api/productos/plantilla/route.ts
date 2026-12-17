import { alBackend } from "@/lib/al-backend";
import { NextResponse } from "next/server";

import { getSession, getUser } from "@/lib/session";

/**
 * Entrega la plantilla del catalogo al navegador.
 *
 * Hace falta un handler y no basta con un enlace directo al backend: la sesion
 * vive en una cookie httpOnly de este dominio, y el backend pide la cabecera
 * Authorization. El navegador no puede poner ninguna de las dos, asi que el
 * archivo lo baja el servidor y lo reenvia.
 *
 * El negocio NO se toma del parametro sin mas: se comprueba contra la sesion.
 * Si no, cualquiera cambiaria el id en la URL y se bajaria la plantilla de
 * otro negocio —hoy es un archivo fijo, pero el dia que lleve sus categorias
 * seria una fuga.
 */
export async function GET(request: Request) {
  const [user, session] = await Promise.all([getUser(), getSession()]);
  if (!user || !session) {
    return NextResponse.json({ error: "Sesion no iniciada" }, { status: 401 });
  }

  const pedido = new URL(request.url).searchParams.get("businessId");
  if (!pedido || pedido !== user.businessId) {
    return NextResponse.json({ error: "No tiene acceso a este negocio" }, { status: 403 });
  }

  const base = process.env.BACKEND_URL ?? "http://localhost:8080";

  let respuesta: Response;
  try {
    respuesta = await alBackend(`${base}/api/businesses/${pedido}/products/import/template`, {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "No se pudo contactar el servidor" }, { status: 503 });
  }

  if (!respuesta.ok) {
    return NextResponse.json({ error: "No se pudo bajar la plantilla" },
      { status: respuesta.status });
  }

  return new NextResponse(await respuesta.text(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="catalogo-mezzi.csv"',
      "Cache-Control": "no-store",
    },
  });
}
