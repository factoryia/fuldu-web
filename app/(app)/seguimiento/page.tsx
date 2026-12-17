import Link from "next/link";
import { ArchiveX, ChevronRight, CornerUpRight, Filter, Sparkles } from "lucide-react";

import { listTags } from "@/lib/api";
import { conversationsOf } from "@/lib/inbox-data";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateTagForm, TagManager } from "@/components/seguimiento/tag-manager";
import { relativeTime } from "@/lib/format";

export const metadata = { title: "Seguimiento" };

export default async function SeguimientoPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={CornerUpRight}
          title="Sin negocio asignado"
          description="El seguimiento pertenece a un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_SEGUIMIENTO");
  const businessId = user.businessId;
  const canManage = can(await getAccess(), "PUT_ETIQUETAS");

  const [tags, conversaciones] = await Promise.all([
    withValidSession(() => listTags()),
    withValidSession(() => conversationsOf(businessId)),
  ]);

  // Cuantas conversaciones abiertas lleva cada etiqueta. Es lo que convierte
  // una lista de etiquetas en seguimiento: no cuantas existen, sino cuantas
  // cosas hay pendientes bajo cada una.
  const abiertas = conversaciones.filter((c) => c.status === "OPEN");
  const porEtiqueta = new Map<string, typeof abiertas>();
  for (const c of abiertas) {
    for (const t of c.tags) {
      porEtiqueta.set(t.id, [...(porEtiqueta.get(t.id) ?? []), c]);
    }
  }

  const sinEtiqueta = abiertas.filter((c) => c.tags.length === 0);
  const crear = canManage ? <CreateTagForm /> : undefined;

  return (
    <PageContainer>
      <PageHeader
        title="Seguimiento"
        description="Clasifica las conversaciones con etiquetas. El agente las pone solo, tu ves que queda pendiente bajo cada una, y las que marques como filtro salen en la bandeja."
        action={tags.length > 0 ? crear : undefined}
      />

      {tags.length === 0 ? (
        <EmptyState
          icon={CornerUpRight}
          title="Sin etiquetas todavia"
          description={
            canManage
              ? "Crea una para agrupar lo que se repite: reclamos, pedidos, cotizaciones. El agente las pondra solo cuando sepa de que va el chat. Tu tambien puedes ponerlas a mano con Etiquetar."
              : "El dueno del negocio aun no ha creado ninguna. Cuando existan, las pones desde cada chat con Etiquetar."
          }
          action={crear}
        />
      ) : (
        <div className="space-y-8">
          <TagManager tags={tags} canManage={canManage} />

          <div className="space-y-3">
            {tags.map((t) => {
              const suyas = porEtiqueta.get(t.id) ?? [];
              return (
                // Plegada por defecto: con muchas etiquetas y muchos chats
                // debajo, abrirlas todas convierte la pagina en un scroll
                // interminable. El contador del titulo dice lo que hay dentro
                // sin necesidad de abrirla. El <details> nativo guarda el
                // estado de cada una por separado, sin JavaScript.
                <details key={t.id} className="group [&_summary]:list-none">
                  <summary className="-mx-2 cursor-pointer rounded-lg px-2 py-1.5 transition-colors hover:bg-accent/50">
                    <h2 className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      <ChevronRight
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
                        aria-hidden
                      />
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: t.color }}
                        aria-hidden
                      />
                      {t.name}
                      {t.aiEnabled !== false && (
                        <Badge className="shrink-0 font-normal">
                          <Sparkles className="size-3" aria-hidden />
                          La pone el agente
                        </Badge>
                      )}
                      {/* Las que ademas son filtro salen en la bandeja al lado de
                          "Todos": se dice aqui para que se entienda de donde
                          salen esos botones. */}
                      {t.inboxFilter === true && (
                        <Badge className="shrink-0 font-normal">
                          <Filter className="size-3" aria-hidden />
                          Filtro en la bandeja
                        </Badge>
                      )}
                      {/* Explica por que estos chats siguen abiertos aunque el
                          agente los diera por terminados. */}
                      {t.noArchive === true && (
                        <Badge className="shrink-0 font-normal">
                          <ArchiveX className="size-3" aria-hidden />
                          No archivar
                        </Badge>
                      )}
                      <span className="text-xs font-normal text-muted-foreground tabular-nums">
                        {suyas.length} {suyas.length === 1 ? "abierta" : "abiertas"}
                      </span>
                    </h2>
                  </summary>

                  {suyas.length === 0 ? (
                    <p className="mt-2 rounded-lg border border-dashed border-border px-4 py-3 text-xs text-muted-foreground">
                      Nada pendiente con esta etiqueta. El agente la pondra cuando el chat encaje, o ponla tu con Etiquetar.
                    </p>
                  ) : (
                    <ul className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border">
                      {suyas.map((c) => (
                        <li key={c.id}>
                          <Link
                            href={`/inbox/${c.id}`}
                            className="flex items-baseline justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-accent/50"
                          >
                            <span className="min-w-0">
                              <span className="flex items-center gap-1.5">
                                <span className="truncate text-sm">{c.displayName}</span>
                                {/* Solo cuando consta que la puso el agente. Las
                                    marcas anteriores a que se guardara el origen
                                    no llevan nada: no se les inventa autor. */}
                                {c.tags.find((s) => s.id === t.id)?.source === "AI" && (
                                  <Sparkles
                                    className="size-3 shrink-0 text-muted-foreground"
                                    aria-label="La puso el agente"
                                  />
                                )}
                              </span>
                              {c.lastMessagePreview && (
                                <span className="block truncate text-xs text-muted-foreground">
                                  {c.lastMessagePreview}
                                </span>
                              )}
                            </span>
                            <time
                              dateTime={c.lastMessageAt}
                              className="shrink-0 text-xs text-muted-foreground"
                            >
                              {relativeTime(c.lastMessageAt)}
                            </time>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </details>
              );
            })}

            {sinEtiqueta.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {sinEtiqueta.length}{" "}
                {sinEtiqueta.length === 1 ? "conversacion abierta sin" : "conversaciones abiertas sin"}{" "}
                etiquetar.{" "}
                <Link href="/inbox" className="text-primary hover:underline">
                  Ver en la bandeja
                </Link>
              </p>
            )}
          </div>
        </div>
      )}
    </PageContainer>
  );
}
