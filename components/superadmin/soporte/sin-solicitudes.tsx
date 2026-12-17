import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { SupportBusiness } from "@/types";

/**
 * Los negocios que no han pedido soporte nunca.
 *
 * Es la pregunta que la lista de solicitudes no puede contestar, porque trata
 * justo de los que no salen en ella. Sirve para lo contrario de la cola: ver
 * quien lleva meses sin pedir nada —que puede ser que todo le funcione, o que
 * haya dejado de usar la plataforma y no lo sepamos—.
 *
 * <b>Va plegado por defecto.</b> Es contexto, no trabajo del dia: abierto
 * empujaria la cola hacia abajo, que es justo lo que se viene a mirar. El
 * {@code <details>} nativo se encarga, sin JavaScript ni estado de cliente.
 */
export function SinSolicitudes({ negocios }: { negocios: SupportBusiness[] }) {
  if (negocios.length === 0) return null;

  return (
    <details className="rounded-[var(--radius-lg,22px)] border border-[var(--sa-border-soft,var(--border))] bg-card shadow-[var(--sa-shadow-card,none)]">
      <summary className="flex cursor-pointer items-center justify-between gap-3 px-5 py-4 text-sm font-medium">
        <span>Negocios que no han pedido soporte nunca</span>
        <Badge>{negocios.length}</Badge>
      </summary>

      <ul className="flex flex-wrap gap-2 border-t border-[var(--sa-lines,var(--border))] px-5 py-4">
        {negocios.map((b) => (
          <li key={b.id}>
            {/* Al negocio y no a soporte: desde aqui no hay nada que agendar,
                y lo util es poder mirar su ficha. */}
            <Link
              href={`/negocios/${b.id}`}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-[13px] transition-colors hover:bg-accent"
            >
              <span>{b.name}</span>
              <span className="font-mono text-[11px] text-muted-foreground">{b.slug}</span>
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
