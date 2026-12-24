import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { AvisoBadge } from "@/components/flota/aviso-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { fechaCorta } from "@/lib/flota";
import type { AvisoDeFlota } from "@/types";

const GRUPOS = [
  { estado: "VENCIDO", titulo: "Vencidos" },
  { estado: "FALTA", titulo: "Sin cargar" },
  { estado: "POR_VENCER", titulo: "Vencen en los próximos 30 días" },
] as const;

/** Lo que hay que resolver en la flota, lo mas urgente primero. Cada fila lleva a los documentos de esa ficha. */
export function Vencimientos({ avisos }: { avisos: readonly AvisoDeFlota[] }) {
  if (avisos.length === 0) {
    return (
      <EmptyState
        icon={ShieldCheck}
        title="Nada por renovar"
        description="Aquí salen los documentos vencidos, los que faltan y los que vencen en los próximos 30 días."
      />
    );
  }
  return (
    <div className="space-y-6">
      {GRUPOS.map(({ estado, titulo }) => {
        const suyos = avisos.filter((a) => a.estado === estado);
        if (suyos.length === 0) return null;
        return (
          <section key={estado} aria-label={titulo}>
            <h2 className="mb-2 text-sm font-semibold">
              {titulo} <span className="font-normal tabular-nums text-muted-foreground">{suyos.length}</span>
            </h2>
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {suyos.map((a) => (
                <li key={`${a.duenoId}-${a.documento}`}>
                  <Link
                    href={`/flota/${a.dueno === "VEHICULO" ? "vehiculos" : "conductores"}?ver=${a.duenoId}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm transition-colors hover:bg-accent/60"
                  >
                    <span className="min-w-0 flex-1 basis-40">
                      <span className="block truncate font-medium">{a.duenoNombre}</span>
                      <span className="block truncate text-xs text-muted-foreground">{a.documento}</span>
                    </span>
                    {a.vence && (
                      <span className="text-xs tabular-nums text-muted-foreground">{fechaCorta(a.vence)}</span>
                    )}
                    <AvisoBadge aviso={a} />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
