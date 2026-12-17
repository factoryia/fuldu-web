import { NextResponse, type NextRequest } from "next/server";

import { esRutaAbierta } from "@/lib/rutas-abiertas";

const COOKIE = "omnichannel_session";
const PUBLIC_PATHS = ["/login", "/registro", "/recuperar", "/verificar", "/logout"];

// Las rutas abiertas (portada, legales, callbacks de acceso, tienda publica)
// y el porque de cada una viven en lib/rutas-abiertas.ts, que se prueba solo.

/**
 * Las pantallas de plataforma, que no se miran desde dentro de un negocio.
 *
 * Es la lista de lo que queda fuera del alcance mientras haya una sesion de
 * soporte abierta. Ver {@link enSesionDeSoporte}.
 */
const RUTAS_DE_PLATAFORMA = ["/plataforma", "/negocios", "/superadmin"];

/**
 * Si la cookie lleva una sesion de soporte viva.
 *
 * <b>Es para decidir a donde va el navegador, no si algo esta permitido.</b>
 * Quien decide lo segundo es el backend, que comprueba la sesion contra la base
 * en cada peticion; esto solo evita que la pantalla acabe en un sitio que no
 * corresponde. Por eso basta con mirar si el campo esta, sin validar nada mas:
 * una cookie manipulada no abre ninguna puerta, solo se llevaria a si misma a
 * Ajustes.
 */
function enSesionDeSoporte(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    return Boolean((JSON.parse(raw) as { support?: unknown }).support);
  } catch {
    return false;
  }
}

/**
 * En Next.js 16 este archivo se llama proxy.ts (antes middleware.ts) y la
 * funcion exportada es proxy().
 *
 * Primera barrera: evita renderizar paginas privadas sin sesion.
 *
 * Solo comprueba que la cookie exista; no valida la firma del JWT, porque el
 * secreto vive en el backend. La autorizacion real la aplica el backend en
 * cada peticion, asi que esto es una mejora de experiencia, no la seguridad.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has(COOKIE);
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  // Sin sesion, la portada es el sitio de Mezzi.ai tal cual (public/index.html).
  // Con sesion, la raiz sigue llevando a cada rol a su panel (app/page.tsx).
  if (pathname === "/" && !hasSession) {
    return NextResponse.rewrite(new URL("/index.html", request.url));
  }

  // La portada, los legales y la tienda publica se sirven igual con sesion y sin ella.
  if (esRutaAbierta(pathname)) return NextResponse.next();

  if (!hasSession && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // /logout necesita la sesion presente para poder borrarla. Y /registro la
  // decide su pagina: quien vuelve con el boton atras desde el asistente tiene
  // que poder salir de ahi; rebotarlo a la raiz lo devolvia al asistente en un
  // circulo sin salida (ClickUp de Adriana, 14 de octubre de 2026).
  if (hasSession && isPublic && !pathname.startsWith("/logout") && !pathname.startsWith("/registro")) {
    const url = request.nextUrl.clone();
    // Tras entrar, cada rol aterriza donde le sirve: la raiz decide.
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  /*
    Dentro de una sesion de soporte no se pasea por el panel de plataforma.

    Sin esto, quien esta atendiendo al negocio A puede escribir /negocios/B en
    la barra -o llegar ahi con el boton de atras, o abriendo una pestana- y ver
    la ficha de otro cliente con la banda de arriba diciendo que esta en A. No
    es una fuga: la ficha es del panel de plataforma y su rol le da derecho a
    verla. Es algo distinto y tambien malo: un contexto que dice una cosa y una
    pantalla que muestra otra, que es como se acaba tocando el negocio
    equivocado creyendo que es el correcto.

    Va en el proxy y no en cada pagina porque las formas de llegar son muchas
    -URL a mano, atras, pestana nueva, un enlace guardado- y todas pasan por
    aqui. Repartido por paginas, la que se olvidara seria la puerta.

    Para volver a plataforma se sale de la sesion, que es lo que hace el boton
    que la banda tiene siempre a la vista.
  */
  if (RUTAS_DE_PLATAFORMA.some((p) => pathname.startsWith(p))
      && enSesionDeSoporte(request.cookies.get(COOKIE)?.value)) {
    const url = request.nextUrl.clone();
    url.pathname = "/ajustes";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Se excluyen assets y rutas internas: no tiene sentido comprobarlas.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
