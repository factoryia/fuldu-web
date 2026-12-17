import { AdminListScaffold } from "@/components/admin/admin-list-scaffold";

export const metadata = { title: "Descuentos" };

export default function DescuentosPage() {
  return (
    <AdminListScaffold
      title="Descuentos"
      columns={["Nombre", "Tipo", "Valor", "Estado", "Acciones"]}
      rows={[]}
      emptyTitle="Sin descuentos"
      emptyDescription="Crea reglas de descuento para tu tienda."
    />
  );
}
