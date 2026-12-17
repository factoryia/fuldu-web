import { Store } from "lucide-react";

import { BackendError, getCatalogoDeMeta, getTienda } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { TiendaForm } from "@/components/ajustes/tienda-form";
import { CatalogoDeMetaForm } from "@/components/ajustes/catalogo-de-meta-form";
import type { TiendaConectada } from "@/types";

export const metadata = { title: "Ajustes · Tienda online" };

/**
 * La tienda online del negocio.
 *
 * <h3>Por que es un complemento y no codigo de un cliente</h3>
 *
 * Porque ya se hizo al reves y no sirvio. Una integracion con WooCommerce
 * escrita para un negocio concreto -su dominio, sus categorias, sus marcas,
 * dentro del codigo- funciona para ese y para nadie mas, y el segundo cliente
 * obliga a copiarla entera. Aqui cada negocio pone su direccion y su clave, y
 * el mismo codigo sirve para todos.
 */
export default async function TiendaPage() {
  const user = await getUser();

  if (!user?.businessId || !can(await getAccess(), "GET_INTEGRACIONES")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Store}
            title="Solo el dueno conecta la tienda"
            description="La clave da acceso de lectura a todo el catalogo y a las existencias."
          />
        </div>
      </PageContainer>
    );
  }

  const businessId = user.businessId;

  let tienda: TiendaConectada | null = null;
  let motivo: string | null = null;
  try {
    tienda = await withValidSession(() => getTienda(businessId));
  } catch (e) {
    motivo = e instanceof BackendError ? e.message : String(e);
  }
  const catalogo = await withValidSession(() => getCatalogoDeMeta(businessId)).catch(() => ({ catalogId: null }));

  return (
    <PageContainer content>
      <PageHeader
        title="Tienda online"
        description="Conecta tu tienda y el agente consultara tu catalogo y tus existencias de verdad, sin que tengas que subirlos otra vez aqui."
      />

      {tienda ? (
        <TiendaForm businessId={businessId} tienda={tienda} />
      ) : (
        <Alert variant="error">No se pudo consultar la tienda. {motivo}</Alert>
      )}

      {/* Con catalogo propio (sin tienda externa) el ID del catalogo de Meta va aqui. */}
      {tienda && !tienda.conectada && (
        <div className="mt-6">
          <CatalogoDeMetaForm businessId={businessId} catalogId={catalogo.catalogId} />
        </div>
      )}
    </PageContainer>
  );
}
