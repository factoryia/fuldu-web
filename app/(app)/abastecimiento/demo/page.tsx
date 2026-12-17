import { ClipboardList } from "lucide-react";

import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { DemoDeAbastecimientoCompleto } from "@/components/abastecimiento/demo-de-abastecimiento";

/** Hoy segun Colombia (AAAA-MM-DD); fuera del componente porque leer el reloj no es puro. */
function hoyEnColombia() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Bogota",
  }).format(new Date());
}

export const metadata = { title: "Abastecimiento · demostración" };

/**
 * Recorrido de Abastecimiento -> Control -> bodega con datos inventados, para
 * ensenarlo sin depender del POS. No lee ni escribe nada del negocio.
 */
export default async function DemostracionDeAbastecimientoPage() {
  const user = await getUser();
  if (
    !user?.businessId ||
    !(await businessHasModule(user.businessId, "SUPPLY"))
  ) {
    return (
      <PageContainer>
        <EmptyState
          icon={ClipboardList}
          title="Abastecimiento no está activo"
          description="Lo activa el equipo de mezzi."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_ABASTECIMIENTO");
  const hoy = hoyEnColombia();
  return (
    <PageContainer>
      <PageHeader
        title="Abastecimiento · demostración"
        description="Cómo se calcula lo que hay que pedir, qué pide cada sede y cómo le llega a la bodega."
      />
      <DemoDeAbastecimientoCompleto hoy={hoy} />
    </PageContainer>
  );
}
