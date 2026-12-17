"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { GripVertical, Plus, RotateCcw, X } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  CATALOGO,
  guardarOrden,
  leerOrden,
  ordenPorDefecto,
  widgetsDisponibles,
  type WidgetId,
} from "@/lib/inicio-widgets";
import type { ProductModule } from "@/lib/modulos";
import { WidgetCuerpo, type DatosTablero } from "./widgets";

export function Tablero({
  businessId,
  modules,
  datos,
}: {
  businessId: string;
  modules: readonly ProductModule[] | null | undefined;
  datos: DatosTablero;
}) {
  const disponibles = useMemo(() => widgetsDisponibles(modules), [modules]);
  const montado = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [orden, setOrden] = useState<WidgetId[] | null>(null);
  const [editando, setEditando] = useState(false);
  const [arrastrando, setArrastrando] = useState<WidgetId | null>(null);
  const [sobre, setSobre] = useState<WidgetId | null>(null);

  const ids = montado
    ? (orden ?? leerOrden(businessId, disponibles))
    : ordenPorDefecto(disponibles);

  const persistir = useCallback(
    (siguiente: WidgetId[]) => {
      setOrden(siguiente);
      guardarOrden(businessId, siguiente);
    },
    [businessId],
  );

  const ocultos = disponibles.filter((w) => !ids.includes(w.id));

  function mover(desde: WidgetId, hacia: WidgetId) {
    if (desde === hacia) return;
    const siguiente = [...ids];
    const i = siguiente.indexOf(desde);
    const j = siguiente.indexOf(hacia);
    if (i < 0 || j < 0) return;
    siguiente.splice(i, 1);
    siguiente.splice(j, 0, desde);
    persistir(siguiente);
  }

  function quitar(id: WidgetId) {
    persistir(ids.filter((x) => x !== id));
  }

  function anadir(id: WidgetId) {
    persistir([...ids, id]);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {editando && (
          <button
            type="button"
            className="ds-pill-secondary"
            onClick={() => persistir(ordenPorDefecto(disponibles))}
          >
            <RotateCcw className="mr-1.5 size-3.5" aria-hidden />
            Restablecer
          </button>
        )}
        <button
          type="button"
          className={editando ? "ds-pill-primary h-10 px-5 text-[14px]" : "ds-pill-secondary"}
          onClick={() => setEditando((v) => !v)}
        >
          {editando ? "Listo" : "Personalizar"}
        </button>
      </div>

      {editando && (
        <p className="text-[14px] text-[var(--sa-text-tertiary)]">
          Arrastra un bloque para moverlo. La X lo oculta. Lo que quites vuelve abajo.
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {ids.map((id) => {
          const def = CATALOGO.find((w) => w.id === id);
          if (!def) return null;
          const esAtencion = id === "atencion";
          return (
            <article
              key={id}
              draggable={editando}
              onDragStart={() => setArrastrando(id)}
              onDragEnd={() => {
                setArrastrando(null);
                setSobre(null);
              }}
              onDragOver={(e) => {
                if (!editando) return;
                e.preventDefault();
                setSobre(id);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (arrastrando) mover(arrastrando, id);
                setArrastrando(null);
                setSobre(null);
              }}
              className={cn(
                "transition-opacity duration-150",
                def.span === 2 && "md:col-span-2",
                !esAtencion && "ds-widget",
                editando && "cursor-grab active:cursor-grabbing",
                arrastrando === id && "opacity-50",
                sobre === id && arrastrando && arrastrando !== id && "ring-1 ring-black/10",
              )}
            >
              {editando && (
                <div className="mb-5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--sa-text-secondary)]">
                    <GripVertical className="size-3.5" aria-hidden />
                    {def.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => quitar(id)}
                    aria-label={`Ocultar ${def.label}`}
                    className="ds-icon-circle !h-9 !w-9"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </div>
              )}
              <WidgetCuerpo id={id} datos={datos} />
            </article>
          );
        })}
      </div>

      {editando && ocultos.length > 0 && (
        <section className="rounded-[28px] border border-dashed border-[var(--sa-border-soft)] bg-[var(--sa-surface-soft)] p-7">
          <h2 className="text-[13px] font-medium uppercase tracking-[0.04em] text-[var(--sa-text-tertiary)]">
            Ocultos
          </h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {ocultos.map((w) => (
              <li key={w.id}>
                <button type="button" className="ds-pill-secondary" onClick={() => anadir(w.id)}>
                  <Plus className="mr-1.5 size-3.5" aria-hidden />
                  {w.label}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
