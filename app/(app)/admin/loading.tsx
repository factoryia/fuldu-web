import { AdminPaginaSkeleton } from "@/components/admin/admin-skeletons";

/**
 * Lo que se ve al entrar a cualquier pantalla de la Tienda que no tenga el
 * suyo. Sin este archivo la pantalla anterior se quedaba quieta, sin ninguna
 * senal, hasta que el servidor terminaba.
 */
export default function Loading() {
  return <AdminPaginaSkeleton />;
}
