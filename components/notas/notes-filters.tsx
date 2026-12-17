"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, X } from "lucide-react";

import { cn } from "@/lib/utils";
import type { Tag } from "@/types";

/**
 * Los filtros de las notas: etiquetas y rango de fechas.
 *
 * Escriben en la URL y dejan que la pagina se vuelva a pedir al servidor, el
 * mismo camino que los filtros del registro. No es un rodeo: filtrar aqui
 * exigiria traerse las notas del negocio entero para esconder casi todas, y
 * ademas asi la vista filtrada se puede compartir por enlace y sobrevive a
 * recargar la pagina.
 *
 * Cambiar cualquier filtro vuelve a la pagina 1. Quedarse en la 7 de un
 * resultado que ahora tiene dos paginas es la forma mas rapida de que parezca
 * que no hay nada.
 */
export function NotesFilters({ tags }: { tags: Tag[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pendiente, empezar] = useTransition();

  const elegidas = params.getAll("tagId");
  const desde = params.get("from") ?? "";
  const hasta = params.get("to") ?? "";

  const hayFiltros = elegidas.length > 0 || Boolean(desde || hasta);

  /**
   * Reescribe los parametros y navega.
   *
   * Las etiquetas van aparte porque son el unico parametro que se repite:
   * `?tagId=a&tagId=b`. Con `set` se quedaria solo la ultima.
   */
  function aplicar(cambios: Record<string, string>, etiquetas?: string[]) {
    const siguiente = new URLSearchParams(params.toString());

    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    if (etiquetas) {
      siguiente.delete("tagId");
      for (const id of etiquetas) siguiente.append("tagId", id);
    }

    siguiente.delete("page");
    const query = siguiente.toString();
    empezar(() => router.push(query ? `/notas?${query}` : "/notas", { scroll: false }));
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-3 sm:p-4",
        pendiente && "opacity-60",
      )}
    >
      <Campo etiqueta="Etiquetas">
        <SelectorDeEtiquetas
          tags={tags}
          elegidas={elegidas}
          onChange={(siguientes) => aplicar({}, siguientes)}
        />
      </Campo>

      <Campo etiqueta="Desde">
        <input
          type="date"
          value={desde}
          // El maximo es el otro extremo: el propio campo impide elegir un
          // rango al reves, antes de que el servidor tenga que rechazarlo.
          max={hasta || undefined}
          onChange={(e) => aplicar({ from: e.target.value })}
          className={ESTILO_CONTROL}
        />
      </Campo>

      <Campo etiqueta="Hasta">
        <input
          type="date"
          value={hasta}
          min={desde || undefined}
          onChange={(e) => aplicar({ to: e.target.value })}
          className={ESTILO_CONTROL}
        />
      </Campo>

      {hayFiltros && (
        <button
          type="button"
          onClick={() => aplicar({ from: "", to: "" }, [])}
          className="mb-0.5 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden />
          Quitar filtros
        </button>
      )}
    </div>
  );
}

/**
 * Elige una o varias etiquetas del catalogo del negocio.
 *
 * Lista todas con una marca en las elegidas, como el selector de la bandeja:
 * un negocio tiene diez o quince etiquetas, no mil, y verlas todas recuerda
 * cual es el vocabulario del equipo.
 *
 * <b>Varias etiquetas es O.</b> Se dice en la propia pantalla porque es la
 * unica parte del filtro que se puede entender al reves, y descubrirlo por
 * una lista vacia es la peor forma de averiguarlo.
 */
function SelectorDeEtiquetas({
  tags,
  elegidas,
  onChange,
}: {
  tags: Tag[];
  elegidas: string[];
  onChange: (siguientes: string[]) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  const puestas = new Set(elegidas);
  const resumen =
    elegidas.length === 0
      ? "Todas"
      : elegidas.length === 1
        ? (tags.find((t) => t.id === elegidas[0])?.name ?? "1 etiqueta")
        : `${elegidas.length} etiquetas`;

  return (
    <div ref={caja} className="relative">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={abierto}
        disabled={tags.length === 0}
        className={cn(ESTILO_CONTROL, "flex items-center justify-between gap-2 text-left")}
      >
        <span className="truncate">{tags.length === 0 ? "Sin etiquetas" : resumen}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      </button>

      {abierto && tags.length > 0 && (
        <div
          role="menu"
          className="absolute left-0 top-10 z-40 max-h-72 w-64 overflow-y-auto rounded-xl border border-border bg-popover py-1.5 shadow-lg"
        >
          {tags.map((t) => {
            const puesta = puestas.has(t.id);
            return (
              <button
                key={t.id}
                type="button"
                role="menuitemcheckbox"
                aria-checked={puesta}
                onClick={() =>
                  onChange(
                    puesta ? elegidas.filter((id) => id !== t.id) : [...elegidas, t.id],
                  )
                }
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-accent"
              >
                <span
                  style={{ backgroundColor: t.color }}
                  className="size-2.5 shrink-0 rounded-full"
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate text-[14px]">{t.name}</span>
                {puesta && (
                  <Check className="size-4 shrink-0 text-primary" strokeWidth={2.4} aria-hidden />
                )}
              </button>
            );
          })}

          {elegidas.length > 1 && (
            <p className="border-t border-border px-3 pb-1 pt-2 text-[11px] text-subtle">
              Se muestran las notas con cualquiera de las etiquetas elegidas.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

const ESTILO_CONTROL =
  "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] text-foreground outline-none transition-colors focus-visible:border-ring disabled:opacity-50";

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <label className="min-w-0 flex-1 basis-40 space-y-1">
      <span className="block text-[11px] uppercase tracking-[0.06em] text-subtle">
        {etiqueta}
      </span>
      {children}
    </label>
  );
}
