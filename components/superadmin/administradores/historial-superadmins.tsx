import { ScrollText, ShieldAlert } from "lucide-react";

import { FiltroDelHistorial } from "@/components/superadmin/administradores/filtro-del-historial";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { UrlPagination } from "@/components/ui/url-pagination";
import { emailDateTime } from "@/lib/format";
import { ACCION_LABEL, FILTRO_LABEL, esAlerta, quienLoHizo } from "@/lib/superadmins";
import type { SuperAdminAction, SuperAdminActivityPage } from "@/types";

/**
 * Lo que ha pasado con las cuentas de superadministrador.
 *
 * Sale de la bitacora de la plataforma, la misma tabla que la de cada negocio
 * pero con las filas que no son de ninguno. Incluye lo que NO paso: los
 * intentos rechazados y los accesos negados, marcados aparte, porque son lo que
 * mas interesa encontrar cuando algo huele raro.
 *
 * Sin el User-Agent: aqui se lee de un vistazo. La fila completa esta en la
 * base para quien tenga que investigar.
 */
export function HistorialSuperAdmins({
  pagina,
  basePath,
  accion = null,
}: {
  pagina: SuperAdminActivityPage;
  basePath: string;
  /** La clase de movimiento elegida en el filtro, o null para todo. */
  accion?: SuperAdminAction | null;
}) {
  return (
    <section className="mt-10 space-y-3" aria-labelledby="historial-superadmins">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="historial-superadmins" className="text-base font-semibold tracking-tight">
            Historial
          </h2>
          <p className="text-sm text-muted-foreground">
            Quien creo, desactivo o reactivo cada cuenta, y lo que se intento sin exito.
          </p>
        </div>
        <FiltroDelHistorial accion={accion} basePath={basePath} />
      </div>

      {pagina.items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          {accion ? (
            <EmptyState
              icon={ScrollText}
              title={`Sin ${FILTRO_LABEL[accion].toLowerCase()}`}
              description="No hay movimientos de ese tipo. Elige Todo para ver el historial completo."
            />
          ) : (
            <EmptyState
              icon={ScrollText}
              title="Todavia no hay movimientos"
              description="Aqui quedara cada alta, baja y reactivacion de estas cuentas, con quien la hizo y desde donde."
            />
          )}
        </div>
      ) : (
        <>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {pagina.items.map((evento) => (
              <li key={evento.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:gap-4">
                <div className="shrink-0 text-xs text-muted-foreground sm:w-44">
                  <time dateTime={evento.occurredAt}>{emailDateTime(evento.occurredAt)}</time>
                  {evento.ip && <span className="block">{evento.ip}</span>}
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium">{quienLoHizo(evento)}</span>
                    {esAlerta(evento.action) ? (
                      <Badge variant="danger">
                        <ShieldAlert className="size-3" aria-hidden />
                        {ACCION_LABEL[evento.action]}
                      </Badge>
                    ) : (
                      <Badge variant="neutral">{ACCION_LABEL[evento.action]}</Badge>
                    )}
                  </p>
                  {evento.summary && (
                    <p className="break-words text-sm text-muted-foreground">{evento.summary}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <UrlPagination
            page={pagina.page}
            size={pagina.size}
            total={pagina.total}
            basePath={basePath}
          />
        </>
      )}
    </section>
  );
}
