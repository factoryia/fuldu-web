import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";

export default function Loading() {
  return <PageContainer content>
    <PageHeader title="Asistentes personales" />
    <p className="text-sm text-muted-foreground" role="status">Cargando la administración de asistentes…</p>
  </PageContainer>;
}
