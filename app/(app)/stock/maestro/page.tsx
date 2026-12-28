import { Boxes } from "lucide-react";

import {
  BackendError,
  consultarAbastecimiento,
  getCategoriasDeSedes,
  getMaestroDeInsumos,
} from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { MaestroDeInsumos } from "@/components/abastecimiento/maestro-de-insumos";
import type { CategoriaDeSede, InsumoDelMaestroConEntrega, SedePos } from "@/types";

export const metadata = { title: "Maestro de insumos" };

/**
 * Stock > Maestro de insumos (Al Carbon, spec v1.0 del 9 nov 2026): con que
 * modalidad se pide cada insumo (Kardex, manual o frecuencia), de donde llega,
 * sus minimos y maximos por categoria de sede y la categoria de cada sede.
 * Nada de esto esta fijo en el codigo: se cambia aqui y vale en el siguiente
 * calculo.
 */
export default async function MaestroPage({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string; conversion?: string }>;
}) {
  const { ver, conversion } = await searchParams;
  const user = await getUser();
  const businessId = user?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "SUPPLY"))) {
    return (
      <PageContainer>
        <EmptyState icon={Boxes} title="Abastecimiento no está activo" description="Lo activa el equipo de fuldu." />
      </PageContainer>
    );
  }
  await requirePage("GET_ABASTECIMIENTO");
  const acceso = await getAccess();

  let insumos: InsumoDelMaestroConEntrega[] = [];
  let categorias: { nombre: string; categoria: CategoriaDeSede }[] = [];
  let sedes: SedePos[] = [];
  let error: string | null = null;
  try {
    [insumos, categorias, sedes] = await Promise.all([
      withValidSession(() => getMaestroDeInsumos(businessId)),
      withValidSession(() => getCategoriasDeSedes(businessId)),
      withValidSession(() => consultarAbastecimiento<SedePos[]>(businessId, "sedes")).catch(() => []),
    ]);
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudo cargar el maestro.";
  }

  return (
    <PageContainer>
      <PageHeader
        title="Maestro de insumos"
        description="Cómo se pide cada insumo (Kardex, manual o por frecuencia), de dónde llega y sus mínimos y máximos por categoría de sede."
        action={
          <ButtonLink href="/stock" variant="outline" size="sm">
            Volver a Stock
          </ButtonLink>
        }
      />
      {error ? (
        <Alert variant="error">{error}</Alert>
      ) : (
        <MaestroDeInsumos
          businessId={businessId}
          insumos={insumos}
          categorias={categorias}
          sedesDelPos={sedes.filter((s) => !/planta|bodega/i.test(s.sede)).map((s) => s.sede)}
          puedeEditar={can(acceso, "PUT_ABASTECIMIENTO")}
          pestana={ver}
          faltaConversion={conversion === "falta"}
        />
      )}
    </PageContainer>
  );
}
