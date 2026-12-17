import { redirect } from "next/navigation";

/** Inventario se partio en Abastecimiento, Control y Stock (octubre de 2026): los enlaces viejos siguen sirviendo. */
export default function InventarioPage() {
  redirect("/stock");
}
