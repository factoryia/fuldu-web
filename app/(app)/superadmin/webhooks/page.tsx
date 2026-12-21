import { AlertTriangle, Webhook } from "lucide-react";

import { BackendError, getMetaWebhookEvents, getMetaWebhooks } from "@/lib/api";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { MetaWebhooks, WebhookEvento } from "@/types";

export const metadata = { title: "Webhooks" };

/**
 * Que webhooks tiene Meta hacia mezzi.
 *
 * Se mira cuando un canal dice "Activo" y no trae mensajes: sin esto, saber si
 * Meta nos manda algo pedia leer el log del servidor mientras alguien escribia
 * un mensaje de prueba. Lo pregunta a Meta en cada carga; no se guarda nada.
 */
export default async function WebhooksPage() {
  let datos: MetaWebhooks | null = null;
  let motivo: string | null = null;
  try {
    datos = await withValidSession(() => getMetaWebhooks());
  } catch (e) {
    motivo = e instanceof BackendError ? e.message : String(e);
  }

  // Si esto falla, la pagina sigue: lo de arriba -lo que Meta dice que manda-
  // es lo que se viene a mirar, y perderlo por la tabla de abajo seria peor.
  const eventos: WebhookEvento[] = await withValidSession(() => getMetaWebhookEvents(50))
    .catch(() => []);

  const instagram = datos?.app.find((s) => s.producto === "instagram");

  return (
    <PageContainer content>
      <PageHeader
        title="Webhooks de Meta"
        description="Lo que Meta dice que nos envia. Si un producto no esta aqui, sus mensajes no llegan a la bandeja."
      />

      {motivo && <Alert variant="error">{motivo}</Alert>}

      {datos && (
        <div className="space-y-6">
          {!instagram && (
            <Alert variant="warning">
              Instagram no esta suscrito a los webhooks de la app. Mientras siga asi, los mensajes
              directos no llegan a la bandeja aunque la cuenta aparezca conectada. Se arregla en el
              panel de Meta: Webhooks → Instagram → suscribir el campo <strong>messages</strong>.
            </Alert>
          )}

          <section className="space-y-3">
            <div>
              <h2 className="font-medium">Productos suscritos</h2>
              <p className="text-sm text-muted-foreground">
                Cada producto manda solo los campos que tiene marcados.
              </p>
            </div>

            {datos.app.length === 0 ? (
              <EmptyState
                icon={AlertTriangle}
                title="La app no tiene webhooks"
                description="Meta no enviara ningun mensaje a fuldu hasta que se suscriba al menos un producto."
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2 font-medium">Producto</th>
                      <th className="px-4 py-2 font-medium">Campos</th>
                      <th className="px-4 py-2 font-medium">URL</th>
                      <th className="px-4 py-2 font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datos.app.map((s) => (
                      <tr key={s.producto} className="border-t border-border align-top">
                        <td className="px-4 py-2 font-medium">{s.producto}</td>
                        <td className="px-4 py-2 text-muted-foreground">
                          {s.campos.length > 0 ? s.campos.join(", ") : "ninguno"}
                        </td>
                        <td className="max-w-[22rem] truncate px-4 py-2 text-xs text-muted-foreground">
                          {s.callbackUrl ?? "—"}
                        </td>
                        <td className="px-4 py-2">
                          {s.activa ? <Badge variant="success">Activo</Badge> : <Badge variant="neutral">Inactivo</Badge>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div>
              <h2 className="font-medium">Cuentas de Instagram y Facebook conectadas</h2>
              <p className="text-sm text-muted-foreground">
                Una cuenta sin campos suscritos esta conectada en fuldu pero muda: hay que volver a
                conectarla desde Cuentas en la bandeja.
              </p>
            </div>

            {datos.canales.length === 0 ? (
              <EmptyState
                icon={Webhook}
                title="Ningun negocio tiene Instagram o Facebook conectado"
                description="Cuando alguien conecte una cuenta, aparecera aqui con sus campos."
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2 font-medium">Negocio</th>
                      <th className="px-4 py-2 font-medium">Canal</th>
                      <th className="px-4 py-2 font-medium">Cuenta</th>
                      <th className="px-4 py-2 font-medium">Campos suscritos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datos.canales.map((c) => (
                      <tr key={`${c.provider}-${c.accountRef}`} className="border-t border-border align-top">
                        <td className="px-4 py-2 font-medium">{c.negocio}</td>
                        <td className="px-4 py-2 text-muted-foreground">{c.provider}</td>
                        <td className="px-4 py-2 text-xs text-muted-foreground">{c.accountRef}</td>
                        <td className="px-4 py-2">
                          {c.error ? (
                            <span className="text-destructive">{c.error}</span>
                          ) : c.campos.length > 0 ? (
                            <span className="text-muted-foreground">{c.campos.join(", ")}</span>
                          ) : (
                            <span className="text-destructive">sin campos: no llegan mensajes</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div>
              <h2 className="font-medium">Lo que ha llegado</h2>
              <p className="text-sm text-muted-foreground">
                Los ultimos avisos que Meta mando de verdad, con su hora. Sin el contenido de
                nadie: solo que producto, que cuenta y cuantos mensajes traia. Se guardan catorce
                dias, para que un despliegue no se los lleve.
              </p>
            </div>

            {eventos.length === 0 ? (
              <EmptyState
                icon={Webhook}
                title="Todavia no ha llegado ningun aviso"
                description="Si hay cuentas conectadas y aqui no aparece nada, Meta no nos esta enviando: mira arriba que productos estan suscritos."
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2 font-medium">Hora</th>
                      <th className="px-4 py-2 font-medium">Producto</th>
                      <th className="px-4 py-2 font-medium">Cuenta</th>
                      <th className="px-4 py-2 font-medium">Campos</th>
                      <th className="px-4 py-2 font-medium">Mensajes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {eventos.map((e, i) => (
                      <tr key={`${e.recibido}-${i}`} className="border-t border-border align-top">
                        <td className="px-4 py-2 text-xs text-muted-foreground">
                          {new Date(e.recibido).toLocaleString("es-CO", {
                            day: "2-digit",
                            month: "short",
                            hour: "numeric",
                            minute: "2-digit",
                            hour12: true,
                            timeZone: "America/Bogota",
                          })}
                        </td>
                        <td className="px-4 py-2">
                          {e.rechazado ? (
                            <span className="flex items-center gap-1.5 text-destructive">
                              <AlertTriangle className="size-3.5" aria-hidden />
                              Rechazado por firma
                            </span>
                          ) : (
                            e.producto
                          )}
                        </td>
                        <td className="px-4 py-2 text-xs text-muted-foreground">{e.cuenta ?? "—"}</td>
                        <td className="px-4 py-2 text-xs text-muted-foreground">
                          {e.campos.length > 0 ? e.campos.join(", ") : "—"}
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">{e.mensajes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </PageContainer>
  );
}
