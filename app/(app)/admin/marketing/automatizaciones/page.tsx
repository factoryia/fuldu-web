import { AdminListScaffold } from "@/components/admin/admin-list-scaffold";

export const metadata = { title: "Automatizaciones" };

export default function AutomatizacionesPage() {
  return (
    <AdminListScaffold
      title="Automatizaciones"
      columns={["Flujo", "Disparador", "Estado", "Ultima ejecucion", "Acciones"]}
      rows={[]}
      emptyTitle="Sin automatizaciones"
      emptyDescription="Automatiza seguimiento post-compra o carritos abandonados."
    />
  );
}
