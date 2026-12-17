import { AdminListScaffold } from "@/components/admin/admin-list-scaffold";

export const metadata = { title: "Cupones" };

export default function CuponesPage() {
  return (
    <AdminListScaffold
      title="Cupones"
      columns={["Codigo", "Descuento", "Usos", "Estado", "Acciones"]}
      rows={[]}
      emptyTitle="Sin cupones"
      emptyDescription="Genera codigos para tus clientes."
    />
  );
}
