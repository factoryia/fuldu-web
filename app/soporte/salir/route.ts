import { NextResponse, type NextRequest } from "next/server";

import { origenDe } from "@/lib/oauth";
import { salirDelNegocio } from "@/lib/soporte-sesion";

/**
 * La salida de emergencia de una sesion de soporte.
 *
 * <h3>Para que existe, si ya hay un boton</h3>
 *
 * El boton de la banda es una server action y cubre la salida voluntaria. Esto
 * cubre la otra: cuando el backend deja de aceptar el token -la sesion vencio, o
 * alguien la cerro desde otro sitio- las pantallas empiezan a recibir 401, y sin
 * este camino el destino era {@code /logout}, que echa a la persona del producto
 * entero. Perder tambien la sesion de plataforma por haberse quedado mirando un
 * negocio es un castigo raro, y lleva a volver a escribir la contrasena por algo
 * que no hizo mal.
 *
 * Aqui se limpia lo de soporte, se recupera la sesion de plataforma y se vuelve
 * al tablero con el motivo a la vista.
 *
 * <b>No cierra la sesion en el backend</b>, y no hace falta: por aqui se pasa
 * cuando el token ya no vale -vencida, o cerrada desde otro sitio-, asi que no
 * hay nada que cerrar y el barrido dejara el evento de vencimiento. Llamar a
 * finalizar aqui escribiria un cierre a mano sobre algo que cerro el reloj.
 *
 * <h3>Es un route handler y no una pagina</h3>
 *
 * Porque hay que escribir cookies, y eso solo puede hacerse desde un route
 * handler o una server action: un Server Component no puede. Es el mismo montaje
 * que {@code /logout}.
 *
 * <h3>Sobre que sea un GET</h3>
 *
 * Salir tiene efecto, y un GET con efecto lo dispara cualquier prefetch. Por eso
 * aqui no llega ningun {@code <Link>}: solo se entra por una redireccion del
 * servidor. El camino que sale de un clic es la server action, que va por POST.
 */
export async function GET(request: NextRequest) {
  const motivo = request.nextUrl.searchParams.get("motivo");
  const destino = await salirDelNegocio();

  // Como en /logout: el origen de las cabeceras del proxy, no el 0.0.0.0:3000 del servidor.
  const [ruta, query] = destino.split("?");
  const url = new URL(ruta, origenDe(request));
  url.search = query ? `?${query}` : motivo ? `?sesion=${motivo}` : "";

  return NextResponse.redirect(url);
}
