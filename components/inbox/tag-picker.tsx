"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Check, Plus, Tag as TagIcon } from "lucide-react";

import { toggleTagAction } from "@/lib/actions/tags";
import { cn } from "@/lib/utils";
import type { Tag } from "@/types";

/**
 * Elige que etiquetas lleva una conversacion.
 *
 * Lista todas las del negocio con una marca en las puestas, en vez de un
 * buscador: un negocio tiene diez o quince etiquetas, no mil, y verlas todas
 * recuerda cual es el vocabulario del equipo. Un buscador obligaria a saberse
 * los nombres de memoria.
 *
 * Crear etiquetas nuevas no se hace aqui a proposito: eso lo decide el dueno y
 * vive en Seguimiento. Si se pudiera crear al vuelo, en un mes habria tres
 * variantes de "urgente" y el filtro dejaria de servir.
 */
export function TagPicker({
  conversationId,
  all,
  selected,
}: {
  conversationId: string;
  all: Tag[];
  selected: Tag[];
}) {
  const [abierto, setAbierto] = useState(false);
  const [pending, startTransition] = useTransition();
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setAbierto(false);
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  const puestas = new Set(selected.map((t) => t.id));

  return (
    <div ref={caja} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        title="Etiquetas"
        className={cn(
          "flex items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
          selected.length === 0 ? "h-9 gap-1.5 px-2.5 text-sm" : "size-9",
          abierto && "bg-accent text-foreground",
        )}
      >
        <TagIcon className="size-[18px]" strokeWidth={1.7} aria-hidden />
        {selected.length === 0 && <span>Etiquetar</span>}
      </button>

      {abierto && (
        <div
          role="menu"
          className="absolute right-0 top-11 z-40 max-h-80 w-60 overflow-y-auto rounded-xl border border-border bg-popover py-1.5 shadow-lg"
        >
          {all.length === 0 ? (
            <p className="px-3 py-3 text-[13px] text-muted-foreground">
              Todavia no hay etiquetas.{" "}
              <Link href="/seguimiento" className="text-primary hover:underline">
                Crealas en Seguimiento
              </Link>
              .
            </p>
          ) : (
            all.map((t) => {
              const puesta = puestas.has(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={puesta}
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await toggleTagAction(t.id, conversationId, !puesta);
                    })
                  }
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-accent disabled:opacity-50"
                >
                  <span
                    style={{ backgroundColor: t.color }}
                    className="size-2.5 shrink-0 rounded-full"
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate text-[14px]">{t.name}</span>
                  {puesta && <Check className="size-4 shrink-0 text-primary" strokeWidth={2.4} aria-hidden />}
                </button>
              );
            })
          )}

          <div className="mt-1 border-t border-border px-3 pb-1 pt-2">
            <Link
              href="/seguimiento"
              className="flex items-center gap-1.5 text-[12px] text-subtle transition-colors hover:text-foreground"
            >
              <Plus className="size-3" aria-hidden />
              Gestionar etiquetas
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
