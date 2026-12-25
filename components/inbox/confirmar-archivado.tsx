"use client";

import { cn } from "@/lib/utils";
import type { Tag } from "@/types";

/**
 * La pregunta antes de archivar a mano un chat con etiquetas "No archivar".
 *
 * Va dentro del propio menu, igual que las de vaciar y eliminar: el menu
 * cambia de cara en vez de abrir un dialogo del navegador, que se acepta sin
 * leerlo. Nombra las etiquetas que se van a quitar porque es lo unico que
 * cambia respecto a archivar un chat cualquiera; si la pantalla aun no las
 * conoce -el servidor fue quien aviso-, lo dice sin nombrarlas.
 *
 * El boton no va en rojo: archivar se deshace con "Reabrir", y lo que se
 * pierde son etiquetas que se vuelven a poner con un clic.
 *
 * @param compacto la medida del menu de la cabecera, mas estrecho que el del
 *   clic derecho.
 */
export function ConfirmarArchivado({
  etiquetas,
  pending,
  onConfirmar,
  onCancelar,
  compacto = false,
}: {
  etiquetas: Tag[];
  pending: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
  compacto?: boolean;
}) {
  const una = etiquetas.length === 1;

  return (
    <div className={compacto ? "px-2.5 py-1.5" : "px-3 py-1"}>
      <p className="text-[13px] font-medium">Archivar esta conversacion</p>
      <p
        className={cn(
          "mt-1 leading-snug text-muted-foreground",
          compacto ? "text-[11px]" : "text-[12px]",
        )}
      >
        {etiquetas.length === 0
          ? 'Tiene etiquetas marcadas como "No archivar". Si continuas, se archiva y se le quitan esas etiquetas.'
          : `Tiene ${una ? "una etiqueta marcada" : "etiquetas marcadas"} como "No archivar". Si continuas, se archiva y se le ${una ? "quita" : "quitan"}:`}
      </p>

      {etiquetas.length > 0 && (
        <span className="mt-1.5 flex flex-wrap gap-1">
          {etiquetas.map((t) => (
            <span
              key={t.id}
              className="inline-flex max-w-full items-center gap-1 rounded-full border border-border px-1.5 py-0.5 text-[11px] leading-none text-muted-foreground"
            >
              <span
                style={{ backgroundColor: t.color }}
                className="size-1.5 shrink-0 rounded-full"
                aria-hidden
              />
              <span className="truncate">{t.name}</span>
            </span>
          ))}
        </span>
      )}

      <div className={cn("flex items-center", compacto ? "mt-2 gap-1.5" : "mt-2.5 gap-2 pb-1")}>
        <button
          type="button"
          disabled={pending}
          onClick={onConfirmar}
          className={cn(
            "bg-primary-solid font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50",
            compacto ? "rounded-md px-2 py-1 text-[12px]" : "rounded-lg px-2.5 py-1.5 text-[13px]",
          )}
        >
          {pending ? "Archivando..." : "Si, archivar"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={onCancelar}
          className={cn(
            "text-muted-foreground transition-colors hover:bg-accent disabled:opacity-50",
            compacto ? "rounded-md px-2 py-1 text-[12px]" : "rounded-lg px-2.5 py-1.5 text-[13px]",
          )}
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
