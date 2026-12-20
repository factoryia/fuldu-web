import { NextResponse } from "next/server";

import { alBackend } from "@/lib/al-backend";
import { getSession, getUser } from "@/lib/session";

/**
 * Entrega al navegador el Excel de ejemplo para importar clientes.
 *
 * Como la plantilla del catalogo: la sesion vive en una cookie httpOnly y el
 * backend pide la cabecera Authorization, asi que el archivo lo baja el
 * servidor. El negocio del parametro se compara con el de la sesion: nadie se
 * baja nada de otro negocio cambiando el id.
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
    respuesta = await alBackend(`${base}/api/businesses/${pedido}/customers/import/template`, {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "No se pudo contactar el servidor" }, { status: 503 });
  }

  if (!respuesta.ok) {
    return NextResponse.json({ error: "No se pudo bajar la plantilla" }, { status: respuesta.status });
  }

  return new NextResponse(await respuesta.arrayBuffer(), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="clientes-fuldu.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
