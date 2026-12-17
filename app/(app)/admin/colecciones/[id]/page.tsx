import { notFound } from "next/navigation";

import { listCollections, listProducts } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { ColeccionEditor } from "@/components/admin/coleccion-editor";

export const metadata = { title: "Coleccion" };

export default async function ColeccionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  const { id } = await params;
  const businessId = user!.businessId!;
  const [colecciones, productos, acceso] = await Promise.all([
    withValidSession(() => listCollections(businessId)),
    withValidSession(() => listProducts(businessId)),
    requirePage("GET_COLECCIONES"),
  ]);
  const coleccion = colecciones.find((c) => c.id === id);
  if (!coleccion) notFound();
  return (
    <ColeccionEditor
      businessId={businessId}
      coleccion={coleccion}
      productos={productos}
      puedeEditar={can(acceso, "PUT_COLECCIONES")}
      puedeBorrar={can(acceso, "DELETE_COLECCIONES")}
    />
  );
}
