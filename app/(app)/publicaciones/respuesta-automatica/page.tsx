import { redirect } from "next/navigation";

/**
 * Se convirtio en un modal dentro de cada publicacion.
 *
 * Era una pagina larga de parametros -a donde mandar, que dice el mensaje
 * directo, que se publica debajo- y esa no es la pregunta: la pregunta es si
 * contesta la IA con una instruccion, o si sale siempre el mismo texto. Se
 * conserva la ruta porque estuvo enlazada desde el menu.
 */
export default function RespuestaAutomaticaPage() {
  redirect("/publicaciones");
}
