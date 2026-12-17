import { redirect } from "next/navigation";

export const metadata = { title: "Clientes" };

/** La ruta vieja: el menu ahora dice Clientes. */
export default function ContactosRedirectPage() {
  redirect("/admin/clientes");
}
