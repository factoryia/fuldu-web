import { Cpu } from "lucide-react";

import { BackendError, getConsumoIa, getModeloDeIa } from "@/lib/api";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { ModeloDeIaForm } from "@/components/ajustes/modelo-de-ia";
import { BarraDeCupo } from "@/components/ia/barra-de-cupo";
import type { ConsumoIa, ModeloDeIa } from "@/types";

export const metadata = { title: "Modelo de IA" };

/**
 * El servidor de modelos que usa este negocio.
 *
 * Sin nada configurado, usa el de mezzi y esta pantalla lo dice. No es un
 * estado de error ni algo a medio hacer: es lo normal.
 */
export default async function AjustesModeloPage({
  searchParams,
}: {
  searchParams: Promise<{ proveedor?: string }>;
}) {
  const { proveedor } = await searchParams;
  const user = await getUser();
  // Hasta permisos v2 la pagina se abria y el backend respondia 403: ahora la puerta va aqui tambien.
  await requirePage("GET_MODELO_IA");

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Cpu}
          title="Sin negocio asignado"
          description="El modelo es de un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  let actual: ModeloDeIa | null = null;
  let motivo: string | null = null;
  try {
    actual = await withValidSession(() => getModeloDeIa(user.businessId!));
  } catch (e) {
    motivo = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
  }

  // El consumo va aparte y sin romper la pagina: si no carga, la llave propia
  // se tiene que poder configurar igual -es justo la salida cuando se acaba el
  // cupo-.
  let consumo: ConsumoIa | null = null;
  try {
    consumo = await getConsumoIa(user.businessId);
  } catch {
    consumo = null;
  }

  return (
    <PageContainer content>
      <PageHeader
        title="Modelo de IA"
        description="Que servidor de modelos usa este negocio para contestar y automatizar."
      />

      <div className="space-y-6">
        {consumo && <BarraDeCupo consumo={consumo} />}

        <Alert variant="info">
          Sin nada aqui, este negocio usa el modelo de fuldu y no hay que hacer
          nada. Configura el tuyo si prefieres que{" "}
          <strong>las conversaciones no salgan de tu servidor</strong>. Se usa
          para todo lo de este negocio: contestar chats, los agentes y las
          automatizaciones.
        </Alert>

        {motivo ? (
          <Alert variant="error">No se pudo cargar la configuracion: {motivo}</Alert>
        ) : (
          <>
            <ModeloDeIaForm businessId={user.businessId} actual={actual} proveedor={proveedor} />

            {/*
              Se avisa antes de encenderlo, no cuando falle. Es la unica
              diferencia de comportamiento que trae usar tu propio servidor, y
              es la que sorprende: con el modelo de fuldu, un fallo deja el
              mensaje para un humano y nadie se entera. Aqui no.
            */}
            <Alert variant="warning">
              Mientras tu servidor este encendido, si deja de responder{" "}
              <strong>la IA de este negocio deja de funcionar</strong> y se
              avisa. No se contesta con el modelo de fuldu por detras: si lo
              hiciera, tus conversaciones saldrian a un tercero justo lo que
              querias evitar, y sin que nadie lo notara. Para volver al de
              fuldu, apagalo aqui.
            </Alert>
          </>
        )}
      </div>
    </PageContainer>
  );
}
