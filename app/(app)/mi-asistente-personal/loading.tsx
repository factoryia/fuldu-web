import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";

export default function Loading() {
  return <PageContainer content>
    <PageHeader title="Mi asistente personal" />
    <p className="text-sm text-muted-foreground" role="status">Cargando tu asistente personal…</p>
  </PageContainer>;
}
