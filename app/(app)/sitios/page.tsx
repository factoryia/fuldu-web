import { redirect } from "next/navigation";

/** Enlaces viejos a /sitios: ahora vive bajo el layout de Tienda. */
export default function SitiosRedirect() {
  redirect("/admin/sitios");
}
