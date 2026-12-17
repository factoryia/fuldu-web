import { BookOpen, ExternalLink } from "lucide-react";

import type { ChannelDoc } from "@/lib/channels";

/**
 * Enlaces a la documentacion del proveedor elegido.
 *
 * Cada opcion trae la suya: Chatwoot/Meta para las bandejas que creamos,
 * YCloud para la cuenta que trae el cliente. Si se anade otro proveedor
 * propio, entra con sus docs y no hay que tocar este componente.
 */
export function ProviderDocs({ docs }: { docs: readonly ChannelDoc[] }) {
  if (docs.length === 0) return null;

  return (
    <div className="space-y-2">
      <p className="inline-flex items-center gap-1.5 text-sm font-medium">
        <BookOpen className="size-3.5 text-muted-foreground" aria-hidden />
        Documentacion
      </p>
      <ul className="space-y-1.5">
        {docs.map((doc) => (
          <li key={doc.href}>
            <a
              href={doc.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              {doc.label}
              <ExternalLink className="size-3" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
