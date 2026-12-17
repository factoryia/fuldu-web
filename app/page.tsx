import { redirect } from "next/navigation";

import { getSetup } from "@/lib/api";
import { getSupportSession, getUser } from "@/lib/session";

const TITULO = "mezzi \u00b7 Tus clientes escriben por todas partes. mezzi responde en todas.";
const DESCRIPCION =
  "WhatsApp, Instagram, Facebook y correo en una sola bandeja, con agentes de IA que atienden, venden y agendan por tu negocio las 24 horas, y tu equipo entra cuando hace falta.";

export const metadata = {
  // absolute: la portada no lleva el sufijo del template, ya nombra la marca.
  title: { absolute: TITULO },
  description: DESCRIPCION,
  openGraph: { title: TITULO, description: DESCRIPCION, url: "/" },
  twitter: { title: TITULO, description: DESCRIPCION },
};

export default async function RootPage() {
  const user = await getUser();

  // Sin sesion, la raiz es la pagina publica del producto. Antes redirigia al
  // acceso: una plataforma que se contrata desde internet necesita una puerta
  // de entrada que explique que es, no un formulario a secas.
  // Una cookie vieja que ya no abre sesion: el sitio de Mezzi.ai, como a
  // cualquiera sin sesion (el proxy lo reescribe a public/index.html).
  if (!user) redirect("/index.html");

  // Un super admin administra la plataforma y no tiene bandeja ni configuracion
  // propia; un asesor atiende, no configura. Ninguno pasa por el asistente.
  //
  // Aterriza en Plataforma y no en Negocios: la lista de negocios es una tabla
  // para buscar uno concreto y no dice nada del estado del conjunto -cuantos
  // conectaron, cuantos se quedaron a medias, cuanto se movio este mes-. Ese es
  // el primer vistazo de quien administra esto, y Negocios sigue a un clic.
  //
  // El asesor entra directo a la bandeja y no al panel a proposito: es donde
  // pasa el dia, y un panel de por medio le cobraria un clic en cada entrada
  // para contarle cosas que no decide el.
  // Salvo que este dentro de un negocio: alli la raiz es el panel del cliente,
  // no el de la plataforma. El proxy tambien lo redirigiria, pero encadenar dos
  // saltos para llegar al mismo sitio se nota al entrar.
  if (user.role === "SUPER_ADMIN") {
    redirect((await getSupportSession()) ? "/ajustes" : "/plataforma");
  }
  if (user.role === "AGENT") redirect("/inbox");

  // Quien no termino de configurar su negocio vuelve donde lo dejo.
  //
  // La consulta ocurre solo aqui, en la redireccion de entrada, y no en cada
  // pagina del panel: seria una llamada extra por navegacion para responder
  // algo que cambia una sola vez en la vida de la cuenta.
  //
  // Un backend caido no debe dejar a nadie sin poder entrar: ante la duda se
  // sigue al camino de siempre y, como mucho, vera el asistente mas tarde.
  let faltaConfigurar = false;
  try {
    faltaConfigurar = !(await getSetup()).completed;
  } catch {
    /* sin respuesta del servidor no hay nada que decidir */
  }

  // Fuera del try a proposito: redirect() lanza internamente y el catch de
  // arriba se lo tragaria, dejando a todo el mundo en la bandeja para siempre.
  if (faltaConfigurar) redirect("/onboarding");

  redirect("/inicio");
}
