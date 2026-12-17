import { redirect } from "next/navigation";

/**
 * Aqui vivia el editor visual de bloques. Se reemplazo por Sitios (crear la
 * pagina con IA, describiendola), octubre de 2026. Queda el desvio para los
 * enlaces guardados.
 */
export default function ProductosTiendaRedirect() {
  redirect("/admin/sitios");
}
