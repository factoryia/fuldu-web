import { Building2 } from "lucide-react";

import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button-link";

/**
 * El negocio pedido no existe.
 *
 * Pantalla propia y no la frontera de error: un identificador que no esta no es
 * un fallo del sistema, y decir "no se pudo cargar" mandaria a soporte a
 * reintentar algo que nunca va a funcionar. Pasa de verdad cuando alguien
 * comparte un enlace viejo o teclea mal un id.
 */
export default function NotFound() {
  return (
    <PageContainer>
      <div className="mx-auto max-w-md">
        <EmptyState
          icon={Building2}
          title="Ese negocio no existe"
          description="El identificador no corresponde a ningun negocio de la plataforma. Puede que el enlace sea viejo."
          action={
            <ButtonLink href="/negocios" variant="outline">
              Ver todos los negocios
            </ButtonLink>
          }
        />
      </div>
    </PageContainer>
  );
}
