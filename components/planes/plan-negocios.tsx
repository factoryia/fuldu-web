import Link from "next/link";
import { Building2, ChevronRight, SearchX, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { UrlPagination } from "@/components/ui/url-pagination";
import { StatusBadge } from "@/components/negocios/status-badge";
import { Fecha } from "@/components/negocios/ficha/dato";
import { cn } from "@/lib/utils";
import type { PlanBusinesses } from "@/types";

/**
 * Los negocios que tienen este plan.
 *
 * <h3>Solo asociaciones vigentes</h3>
 *
 * Sale del plan que cada negocio tiene HOY. Un cliente que estuvo en este plan
 * y se paso a otro no aparece aqui: cambiar de plan reemplaza y no acumula. Su
 * paso por este plan queda en la bitacora del negocio, que es donde se lee la
 * historia, y mezclarlo con esta lista haria imposible saber a quien afecta
 * retirar el plan.
 *
 * <h3>Los agentes se comparan con el tope</h3>
 *
 * Cada fila lleva "usados / permitidos" y no solo el numero de gente. Un 12
 * suelto no dice nada; un "12 / 10" dice que ese negocio se paso, que es la
 * unica lectura de esta pantalla que hay que hacer fila por fila y la que
 * nadie hace si hay que ir a buscar el tope a otro sitio.
 */
export function PlanNegocios({
  pagina,
  basePath,
  q,
}: {
  pagina: PlanBusinesses;
  /** A donde vuelven los pasos de pagina. */
  basePath: string;
  /** El termino buscado, para poder decir que no coincidio nada con EL. */
  q?: string;
}) {
  const { plan, items, total } = pagina;
  const tope = plan.maxAgents;

  if (total === 0) {
    return q ? (
      <div className="rounded-xl border border-border bg-card">
        <EmptyState
          icon={SearchX}
          title="Sin resultados"
          description={`Ningun negocio con este plan coincide con "${q}".`}
          action={
            <ButtonLink href={basePath} variant="outline">
              Ver todos
            </ButtonLink>
          }
        />
      </div>
    ) : (
      <div className="rounded-xl border border-border bg-card">
        <EmptyState
          icon={Building2}
          title="Ningun negocio tiene este plan"
          description={
            plan.active
              ? "Se asigna desde la ficha de cada negocio, en la pestana Plan."
              : "Este plan esta retirado del catalogo y no lo tiene ningun cliente, asi que retirarlo no afecto a nadie."
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Movil */}
      <ul className="space-y-3 md:hidden">
        {items.map((n) => (
          <li key={n.id} className="rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <Link
                  href={`/negocios/${n.id}`}
                  className="flex items-center gap-1 font-medium hover:underline"
                >
                  <span className="truncate">{n.name}</span>
                  <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
                <p className="truncate font-mono text-xs text-muted-foreground">{n.slug}</p>
              </div>
              <StatusBadge status={n.status} />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
              <span className="text-muted-foreground">
                Desde <Fecha iso={n.assignedAt} nunca="sin fecha" />
              </span>
              <Agentes usados={n.agents} tope={tope} />
            </div>
          </li>
        ))}
      </ul>

      {/* Escritorio */}
      <div className="hidden overflow-hidden rounded-xl border border-border md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left">
              <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Negocio</th>
              <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Identificador</th>
              <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Estado</th>
              <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Agentes</th>
              <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Plan asignado</th>
              <th scope="col" className="px-4 py-2.5">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((n) => (
              <tr key={n.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 font-medium">
                  <Link href={`/negocios/${n.id}`} className="hover:underline">
                    {n.name}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{n.slug}</code>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={n.status} />
                </td>
                <td className="px-4 py-3">
                  <Agentes usados={n.agents} tope={tope} />
                </td>
                <td className="px-4 py-3 text-xs">
                  <Fecha iso={n.assignedAt} nunca="Sin fecha" />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end">
                    <Link
                      href={`/negocios/${n.id}`}
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Abrir ficha
                      <ChevronRight className="size-3.5" aria-hidden />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <UrlPagination
        page={pagina.page}
        size={pagina.size}
        total={total}
        basePath={basePath}
      />
    </div>
  );
}

/**
 * Cuantos agentes usa el negocio de los que le permite el plan.
 *
 * Se pinta en rojo cuando se paso, y solo entonces. Un plan sin tope no puede
 * pasarse por definicion: se dice "de ilimitados" y no se compara nada.
 */
function Agentes({ usados, tope }: { usados: number; tope: number | null }) {
  const pasado = tope !== null && usados > tope;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs tabular-nums",
        pasado ? "text-destructive" : "text-muted-foreground",
      )}
    >
      <Users className="size-3.5" aria-hidden />
      <span className={pasado ? "font-medium" : undefined}>
        {usados} / {tope === null ? "sin tope" : tope}
      </span>
      {pasado && <Badge variant="danger">Pasado</Badge>}
    </span>
  );
}
