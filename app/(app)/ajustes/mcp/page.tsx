import { Plug, KeyRound } from "lucide-react";
import Link from "next/link";

import { BackendError, getBusiness, listApiKeys } from "@/lib/api";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { ConexionMcp } from "@/components/ajustes/conexion-mcp";
import { HERRAMIENTAS_MCP, activaPara } from "@/lib/mcp";
import type { ProductModule } from "@/types";

export const metadata = { title: "Servidor MCP" };

/**
 * Como conectar un cliente de IA a este negocio.
 *
 * Lo que esta pantalla aporta y un README no puede: la lista de herramientas
 * de ESTE negocio. El servidor la arma preguntando que modulos tiene, asi que
 * dos clientes ven cosas distintas, y hasta ahora la unica forma de saber cual
 * te toca era arrancarlo y mirar.
 */
export default async function AjustesMcpPage() {
  const user = await getUser();
  // Hasta permisos v2 la pagina se abria y el backend respondia 403: ahora la puerta va aqui tambien.
  await requirePage("GET_LLAVES_API");

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Plug}
          title="Sin negocio asignado"
          description="Una conexion MCP es de un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  let modulos: ProductModule[] | null = null;
  let llaves = 0;
  let motivo: string | null = null;
  try {
    const [negocio, keys] = await Promise.all([
      withValidSession(() => getBusiness(user.businessId!)),
      withValidSession(() => listApiKeys(user.businessId!)),
    ]);
    modulos = negocio.modules ?? null;
    llaves = keys.filter((k) => k.active).length;
  } catch (e) {
    motivo = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
  }

  const activas = HERRAMIENTAS_MCP.filter((h) => activaPara(h, modulos));

  return (
    <PageContainer content>
      <PageHeader
        title="Servidor MCP"
        description="Conecta un cliente de IA a este negocio: que lea la bandeja, busque en el conocimiento y conteste."
      />

      <div className="space-y-8">
        {motivo && (
          <Alert variant="error">No se pudo leer la configuracion: {motivo}</Alert>
        )}

        {llaves === 0 && !motivo && (
          <Alert variant="info">
            Todavia no tienes ninguna llave activa. Crea una en{" "}
            <Link href="/ajustes/llaves" className="underline underline-offset-2">
              Llaves de API
            </Link>{" "}
            y vuelve: es lo que va en <code className="font-mono text-xs">MEZZI_API_KEY</code>.
          </Alert>
        )}

        <section className="space-y-3">
          <div>
            <h2 className="text-sm font-medium">Como se conecta</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Dos datos. No hay nada que instalar.
            </p>
          </div>
          <ConexionMcp tieneLlave={llaves > 0} />
        </section>

        <section className="space-y-3">
          <div>
            <h2 className="text-sm font-medium">
              Que va a poder hacer{" "}
              <span className="font-normal text-muted-foreground">
                ({activas.length} herramientas)
              </span>
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Sale de los modulos que tiene encendidos este negocio. Si enciendes
              uno, aparece su herramienta; si lo apagas, deja de existir.
            </p>
          </div>

          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {activas.map((h) => (
              <li key={h.nombre} className="flex items-start gap-3 px-3 py-2.5">
                <code className="shrink-0 font-mono text-xs text-foreground">{h.nombre}</code>
                <span className="min-w-0 flex-1 text-sm text-muted-foreground">{h.que}</span>
                {h.escribe && (
                  <span className="shrink-0 rounded-md bg-accent px-1.5 py-0.5 text-xs text-muted-foreground">
                    escribe
                  </span>
                )}
              </li>
            ))}
          </ul>

          <p className="text-xs text-muted-foreground">
            Las marcadas como <strong>escribe</strong> salen del negocio:{" "}
            <code className="font-mono">responder_conversacion</code> le manda un
            mensaje a un cliente de verdad y no se puede deshacer. Todo lo que el
            servidor lee -chats y correos- lo escribieron desconocidos, asi que
            llega marcado como datos y hay un tope de veinte envios por sesion.
          </p>
        </section>
      </div>
    </PageContainer>
  );
}
