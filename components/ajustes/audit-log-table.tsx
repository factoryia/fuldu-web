"use client";

import { useState } from "react";
import { Bot, Cog, LifeBuoy, User } from "lucide-react";

import { AuditLogDetail } from "@/components/ajustes/audit-log-detail";
import { UrlPagination } from "@/components/ui/url-pagination";
import { cn } from "@/lib/utils";
import {
  MODULO_LABEL,
  describir,
  esSoporte,
  etiquetaDeAccion,
  fechaDeEvento,
} from "@/lib/audit";
import type { AuditEvent, AuditPage } from "@/types";

/**
 * El registro, en filas que se leen.
 *
 * Cada fila es una frase: quien, que hizo y cuando. Los identificadores y el
 * nombre tecnico de la accion no aparecen aqui -estan en el detalle- porque el
 * dueno no vino a leer un log, vino a enterarse de que paso en su negocio.
 *
 * La paginacion la pone {@link UrlPagination}: la pagina viaja en la URL y no
 * en estado del navegador, asi que el servidor trae solo las filas de esa
 * pagina y volver atras o compartir el enlace lleva al mismo sitio. Vive
 * aparte porque la lista de negocios de un plan pagina igual, y dos copias del
 * mismo control acaban comportandose distinto.
 */
export function AuditLogTable({
  pagina,
  basePath = "/ajustes/registro",
}: {
  pagina: AuditPage;
  /**
   * Sobre que ruta pagina.
   *
   * Existe porque la misma tabla se pinta en dos sitios: el Registro del
   * negocio, que es donde nacio, y la ficha de plataforma, donde soporte mira
   * la bitacora de un cliente. Con la ruta escrita dentro, pulsar Siguiente
   * desde la ficha sacaba al super admin a los ajustes de un negocio que no es
   * el suyo. El resto de la URL -filtros incluidos- se conserva.
   */
  basePath?: string;
}) {
  const [abierto, setAbierto] = useState<AuditEvent | null>(null);

  return (
    <div className="space-y-3">
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {pagina.items.map((e) => (
          <Fila key={e.id} evento={e} onAbrir={() => setAbierto(e)} />
        ))}
      </div>

      <UrlPagination
        page={pagina.page}
        size={pagina.size}
        total={pagina.total}
        basePath={basePath}
      />

      {abierto && <AuditLogDetail evento={abierto} onClose={() => setAbierto(null)} />}
    </div>
  );
}

function Fila({ evento, onAbrir }: { evento: AuditEvent; onAbrir: () => void }) {
  return (
    <div
      onClick={onAbrir}
      tabIndex={0}
      role="button"
      aria-label={`Ver el detalle: ${etiquetaDeAccion(evento.action)}`}
      onKeyDown={(ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          onAbrir();
        }
      }}
      className="flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-none"
    >
      <span
        className={cn(
          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-border",
          esSoporte(evento) ? "bg-amber-500/10 text-amber-700" : "bg-muted text-muted-foreground",
        )}
        aria-hidden
      >
        <IconoDeActor evento={evento} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-relaxed">
          {describir(evento)}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-subtle">
          <span>{fechaDeEvento(evento.occurredAt)}</span>
          <span aria-hidden>·</span>
          <span>{MODULO_LABEL[evento.module]}</span>
          {evento.ip && (
            <>
              <span aria-hidden>·</span>
              <span className="font-mono">{evento.ip}</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/**
 * Un icono por tipo de actor.
 *
 * Es lo que deja barrer la lista con la vista y ver de un vistazo que hizo una
 * persona y que hizo un proceso, sin leer cada frase. El de soporte es
 * distinto a proposito: no es un integrante mas del equipo.
 */
function IconoDeActor({ evento }: { evento: AuditEvent }) {
  if (esSoporte(evento)) return <LifeBuoy className="size-3.5" />;
  if (evento.actorType === "AGENTE") return <Bot className="size-3.5" />;
  if (evento.actorType === "SISTEMA") return <Cog className="size-3.5" />;
  return <User className="size-3.5" />;
}
