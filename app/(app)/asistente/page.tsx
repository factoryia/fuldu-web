import { redirect } from "next/navigation";

/** El asistente vive en Inicio; los enlaces viejos llegan alla. */
export default function AsistentePage() {
  redirect("/inicio");
}
