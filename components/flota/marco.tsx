import { Bus } from "lucide-react";

import { PestanasDeFlota, type PartesDeFlota } from "@/components/flota/pestanas";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";

/** Lo comun de sus pantallas: el titulo, las pestanas y el error si no cargo. */
export function MarcoDeFlota({ error, children, ...partes }: PartesDeFlota & { error: string | null; children: React.ReactNode }) {
  return (
    <PageContainer>
      <PageHeader title="Flota" description="Servicios, vehículos, conductores y contratos al día." />
      <PestanasDeFlota {...partes} />
      {error ? <Alert variant="error">{error}</Alert> : children}
    </PageContainer>
  );
}

export function FlotaApagada() {
  return (
    <PageContainer>
      <EmptyState icon={Bus} title="Flota no está activo" description="Lo activa el equipo de fuldu." />
    </PageContainer>
  );
}
