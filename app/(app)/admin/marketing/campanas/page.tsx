import { AdminListScaffold } from "@/components/admin/admin-list-scaffold";

export const metadata = { title: "Campanas" };

export default function CampanasPage() {
  return (
    <AdminListScaffold
      title="Campanas"
      columns={["Campana", "Estado", "Alcance", "Conversion", "Acciones"]}
      rows={[]}
      emptyTitle="Sin campanas activas"
      emptyDescription="Crea una campana para promocionar productos."
    />
  );
}
