import { LifeBuoy } from "lucide-react";

import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button-link";

/**
 * La solicitud pedida no existe.
 *
 * Pantalla propia y no la frontera de error: un identificador que no esta no es
 * un fallo del sistema, y decir "no se pudo cargar" mandaria a reintentar algo
 * que nunca va a funcionar.
 */
export default function NotFound() {
  return (
    <PageContainer>
      <div className="mx-auto max-w-md">
        <EmptyState
          icon={LifeBuoy}
          title="Esa solicitud no existe"
          description="El identificador no corresponde a ninguna solicitud de soporte. Puede que el enlace sea viejo o que el negocio se diera de baja."
          action={
            <ButtonLink href="/superadmin/soporte" variant="outline">
              Ver el tablero
            </ButtonLink>
          }
        />
      </div>
    </PageContainer>
  );
}
