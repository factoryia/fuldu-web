import { Layers } from "lucide-react";

import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button-link";

/**
 * El plan pedido no existe.
 *
 * Pantalla propia y no la frontera de error: un identificador que no esta no es
 * un fallo del sistema, y decir "no se pudo cargar" mandaria a reintentar algo
 * que nunca va a funcionar.
 *
 * <b>Un plan retirado NO cae aqui.</b> Sigue existiendo y se abre con
 * normalidad, con su aviso y con los negocios que lo tienen: esto es solo para
 * un id que no corresponde a ningun plan.
 */
export default function NotFound() {
  return (
    <PageContainer>
      <div className="mx-auto max-w-md">
        <EmptyState
          icon={Layers}
          title="Ese plan no existe"
          description="El identificador no corresponde a ningun plan del catalogo. Puede que el enlace sea viejo."
          action={
            <ButtonLink href="/superadmin/planes" variant="outline">
              Ver todos los planes
            </ButtonLink>
          }
        />
      </div>
    </PageContainer>
  );
}
