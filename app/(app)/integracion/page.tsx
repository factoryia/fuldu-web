import { redirect } from "next/navigation";

/** La conexion se administra en Cuentas (sidebar de la bandeja) → WhatsApp. */
export default function IntegrationRedirect() {
  redirect("/ajustes/cuentas/whatsapp");
}
