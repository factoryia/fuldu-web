import { KeyRound } from "lucide-react";

import { BackendError, listApiKeys } from "@/lib/api";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { LlavesDeApi } from "@/components/ajustes/llaves-de-api";
import type { ApiKey } from "@/types";

export const metadata = { title: "Llaves de API" };

/**
 * Las llaves con las que un programa entra a este negocio.
 *
 * Hoy la usa el servidor MCP, pero la llave no sabe nada de MCP: es acceso a
 * la misma API que usa esta pantalla, con los mismos permisos y los mismos
 * modulos.
 */
export default async function AjustesLlavesPage() {
  const user = await getUser();
  // Hasta permisos v2 la pagina se abria y el backend respondia 403: ahora la puerta va aqui tambien.
  await requirePage("GET_LLAVES_API");

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={KeyRound}
          title="Sin negocio asignado"
          description="Una llave es de un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  // El motivo viaja hasta la pantalla en vez de morir en un catch que devuelve
  // null: "no se pudieron cargar" sin decir si fue un permiso, el servidor o
  // la sesion obliga a entrar a la maquina para averiguarlo.
  let llaves: ApiKey[] | null = null;
  let motivo: string | null = null;
  try {
    llaves = await withValidSession(() => listApiKeys(user.businessId!));
  } catch (e) {
    motivo = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
  }

  return (
    <PageContainer content>
      <PageHeader
        title="Llaves de API"
        description="Para conectar un programa a este negocio, como el servidor MCP."
      />

      <div className="space-y-6">
        <Alert variant="info">
          Una llave puede hacer <strong>todo lo de este negocio</strong>: leer y
          responder conversaciones, ver el correo y tocar el conocimiento. No
          puede entrar al panel de plataforma ni crear otras llaves. Si se
          filtra, revocala aqui y el acceso muere al instante.
        </Alert>

        {motivo ? (
          <Alert variant="error">
            No se pudieron cargar las llaves: {motivo}
          </Alert>
        ) : (
          <LlavesDeApi businessId={user.businessId} iniciales={llaves ?? []} />
        )}
      </div>
    </PageContainer>
  );
}
