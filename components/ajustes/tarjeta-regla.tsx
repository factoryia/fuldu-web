import { ChevronDown, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Una respuesta automatica de la bandeja: se entiende cerrada (que hace y si
 * esta activada) y sus opciones solo aparecen al abrirla.
 */
export function TarjetaRegla({
  icono: Icono,
  titulo,
  para,
  activa,
  children,
}: {
  icono: LucideIcon;
  titulo: string;
  para: string;
  activa: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className="regla group rounded-2xl border border-border bg-card">
      <summary className="flex cursor-pointer list-none items-start gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Icono className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{titulo}</span>
          <span className="mt-0.5 block text-[13px] text-muted-foreground">{para}</span>
          <span
            className={cn(
              "mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium",
              activa ? "bg-primary/10 text-primary" : "bg-foreground/[0.06] text-muted-foreground",
            )}
          >
            {activa ? "Activado" : "Apagado"}
          </span>
        </span>
        <ChevronDown className="mt-2 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="border-t border-border p-4 sm:p-5">{children}</div>
    </details>
  );
}
