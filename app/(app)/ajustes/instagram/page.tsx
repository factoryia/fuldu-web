import { redirect } from "next/navigation";

/**
 * Se mudo a Publicaciones. Se conserva la ruta para los enlaces guardados: un
 * marcador que de 404 es peor que uno que lleve al sitio nuevo.
 */
export default function InstagramAutoReplyPage() {
  redirect("/publicaciones");
}
