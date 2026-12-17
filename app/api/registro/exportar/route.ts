import { alBackend } from "@/lib/al-backend";
import { NextResponse } from "next/server";

import { getSession, getUser } from "@/lib/session";

/**
 * Entrega el registro del negocio al navegador, en CSV.
 *
 * Hace falta un handler y no basta con un enlace directo al backend, igual que
 * con la plantilla del catalogo: la sesion vive en una cookie httpOnly de este
 * dominio y el backend pide la cabecera Authorization. El navegador no puede
 * poner ninguna de las dos, asi que el archivo lo baja el servidor y lo
 * reenvia.
 *
 * <b>El negocio NO se toma del parametro sin mas: se comprueba contra la
 * sesion.</b> Aqui esa comprobacion importa mas que en ninguna otra ruta de
 * este tipo — lo que hay al otro lado son los correos, las direcciones IP y el
 * rastro completo del equipo. Es la primera de dos rejas: la de verdad esta en
 * el backend, que rechaza la peticion aunque alguien llame a su API a mano.
 *
 * <h3>De los filtros de la pantalla a los del endpoint</h3>
 *
 * La traduccion vive aqui, en el servidor, y no en el boton. El endpoint del
 * backend tiene un filtro por fuente -las dos bitacoras no comparten enum de
 * accion, y hay constantes que se llaman igual en las dos-, mientras que la
 * pantalla tiene un juego de filtros por pestana. Mapear eso en el cliente
 * habria significado que la URL de descarga se pudiera armar mal desde el
 * navegador; aqui se arma una sola vez y se lee entera.
 *
 * La regla es la siguiente, y es la misma que ve el usuario en la pantalla:
 *
 * - las fechas van a las dos fuentes: es el unico filtro de verdad comun;
 * - la persona tambien, cuando es una persona: en actividad filtra por quien
 *   actuo y en accesos por quien entro, que es la misma pregunta;
 * - lo que solo existe en una pestana -modulo, tipo de actor, la accion- acota
 *   SU fuente y deja la otra entera. Nunca la excluye: que elegir "modulo:
 *   Equipo" borrara del archivo todos los accesos seria un filtro de una
 *   pestana decidiendo en silencio sobre la otra.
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

  const backend = new URLSearchParams();

  // El formato no filtra nada: las dos descargas con los mismos filtros traen
  // exactamente los mismos eventos, y lo unico que cambia es quien escribe el
  // archivo. Se valida aqui igualmente para no reenviar al backend cualquier
  // cosa que llegue en la URL; lo que no reconozca esta lista se queda en CSV,
  // que es el formato con el que nacio esta ruta.
  const formato = pedido.get("format") === "xlsx" ? "xlsx" : "csv";
  backend.set("format", formato);

  // Del <input type="date"> viene "2026-08-28", sin hora. Se manda como el
  // instante de ese dia y "hasta" incluye el dia entero: exactamente el mismo
  // criterio que usa la pagina para consultar, para que el archivo tenga las
  // mismas filas que la pantalla que se estaba mirando.
  const desde = pedido.get("from");
  const hasta = pedido.get("to");
  if (desde) backend.set("from", `${desde}T00:00:00Z`);
  if (hasta) backend.set("to", `${hasta}T23:59:59Z`);

  if (pedido.get("vista") === "accesos") {
    const persona = pedido.get("userId");
    if (persona) {
      backend.set("userId", persona);
      backend.set("actorUserId", persona);
    }
    const accion = pedido.get("action");
    if (accion) backend.set("accessAction", accion);
  } else {
    // "user:<id>" o "type:SISTEMA": el mismo desplegable para personas y para
    // los que no lo son. Solo lo primero tiene equivalente en los accesos —un
    // proceso automatico no entra por el login— y por eso el tipo de actor no
    // se propaga.
    const persona = pedido.get("persona") ?? "";
    if (persona.startsWith("user:")) {
      backend.set("actorUserId", persona.slice(5));
      backend.set("userId", persona.slice(5));
    } else if (persona.startsWith("type:")) {
      backend.set("actorType", persona.slice(5));
    }

    const modulo = pedido.get("module");
    if (modulo) backend.set("module", modulo);
    const accion = pedido.get("action");
    if (accion) backend.set("action", accion);
  }

  const base = process.env.BACKEND_URL ?? "http://localhost:8080";

  let respuesta: Response;
  try {
    respuesta = await alBackend(
      `${base}/api/businesses/${businessId}/audit-log/export?${backend}`,
      {
        headers: { Authorization: `Bearer ${session.token}` },
        cache: "no-store",
      },
    );
  } catch {
    return NextResponse.json({ error: "No se pudo contactar el servidor" }, { status: 503 });
  }

  if (!respuesta.ok) {
    return NextResponse.json(
      { error: "No se pudo descargar el registro" },
      { status: respuesta.status },
    );
  }

  // Los bytes tal cual y no el texto. En CSV porque el archivo empieza por el
  // BOM que hace que Excel lea bien las tildes, y pasar por una cadena es una
  // oportunidad de perderlo; en .xlsx porque es un zip y decodificarlo como
  // texto lo destruiria sin mas.
  //
  // El tipo y el nombre los decide el backend: es quien sabe en que formato lo
  // escribio y si el registro salio entero o recortado. Repetirlos aqui seria
  // tener dos sitios que opinan sobre el mismo archivo.
  return new NextResponse(await respuesta.arrayBuffer(), {
    headers: {
      "Content-Type":
        respuesta.headers.get("Content-Type") ?? "text/csv; charset=utf-8",
      "Content-Disposition":
        respuesta.headers.get("Content-Disposition") ??
        `attachment; filename="registro.${formato}"`,
      "Cache-Control": "no-store",
    },
  });
}
