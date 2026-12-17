import { Lock } from "lucide-react";

import { PageContainer } from "@/components/layout/page-container";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Sin acceso" };

/**
 * A donde manda `requirePage` a quien abre una pantalla que su paquete no le
 * da, por ejemplo tecleando la URL o con un enlace viejo. Antes volvia a la
 * bandeja sin decir nada y parecia un enlace roto.
 */
export default function SinAccesoPage() {
  return (
    <PageContainer>
      <EmptyState
        icon={Lock}
        title="No tienes acceso a esta seccion"
        description="Tu paquete de permisos no la incluye. Si la necesitas, pidele a quien administra el equipo que te la de en Equipo."
        action={
          <ButtonLink href="/inbox" variant="outline">
            Ir a la bandeja
          </ButtonLink>
        }
      />
    </PageContainer>
  );
}
