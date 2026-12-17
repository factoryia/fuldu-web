"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { FiltrosDeSegmento } from "@/lib/segmentacion";
import type { SegmentChannel, Tag } from "@/types";

/**
 * El formulario del segmento: rango del ultimo mensaje del cliente, etiquetas
 * y, si el negocio tiene varios, el numero.
 *
 * Cambiar un control NO busca. La busqueda es el boton: recorrer las
 * conversaciones del negocio en cada clic de una fecha seria caro, y ademas
 * dejaria la lista cambiando debajo de la seleccion mientras se escribe.
 */
export function FiltrosDelSegmento({
  valor,
  onChange,
  onBuscar,
  onRestablecer,
  etiquetas,
  canales,
  hoy,
  buscando,
  problema,
}: {
  valor: FiltrosDeSegmento;
  onChange: (siguiente: FiltrosDeSegmento) => void;
  onBuscar: () => void;
  onRestablecer: () => void;
  etiquetas: Tag[];
  canales: SegmentChannel[];
  /** El dia de hoy en la zona del negocio: no hay mensajes del futuro. */
  hoy: string;
  buscando: boolean;
  /** Lo que impidio la ultima busqueda, si algo lo impidio. */
  problema: string | null;
}) {
  return (
    <form
      className="space-y-4 rounded-xl border border-border bg-card p-4"
      aria-label="Filtros del segmento"
      onSubmit={(e) => {
        e.preventDefault();
        onBuscar();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(2,minmax(0,10rem))_minmax(0,1fr)]">
        <Campo etiqueta="Desde" htmlFor="segmento-desde">
          <input
            id="segmento-desde"
            type="date"
            value={valor.desde}
            max={valor.hasta || hoy}
            onChange={(e) => onChange({ ...valor, desde: e.target.value })}
            className={ESTILO_CONTROL}
          />
        </Campo>
        <Campo etiqueta="Hasta" htmlFor="segmento-hasta">
          <input
            id="segmento-hasta"
            type="date"
            value={valor.hasta}
            min={valor.desde || undefined}
            max={hoy}
            onChange={(e) => onChange({ ...valor, hasta: e.target.value })}
            className={ESTILO_CONTROL}
          />
        </Campo>
        <div className="space-y-1 sm:col-span-2 lg:col-span-1">
          <span id="segmento-etiquetas" className="block text-[11px] uppercase tracking-[0.06em] text-subtle">
            Etiquetas
          </span>
          <SelectorDeEtiquetas
            tags={etiquetas}
            elegidas={valor.etiquetas}
            onChange={(siguientes) => onChange({ ...valor, etiquetas: siguientes })}
          />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Las fechas son las del <strong className="font-medium text-foreground">ultimo mensaje del cliente</strong>,
        en hora de Colombia, y los dos dias entran completos. Los mensajes del equipo, del agente o automaticos no
        cuentan.
      </p>

      {valor.etiquetas.length > 0 && (
        <EtiquetasElegidas
          tags={etiquetas}
          elegidas={valor.etiquetas}
          onQuitar={(id) => onChange({ ...valor, etiquetas: valor.etiquetas.filter((e) => e !== id) })}
        />
      )}

      {valor.etiquetas.length > 1 && (
        <fieldset className="space-y-1.5">
          <legend className="text-[11px] uppercase tracking-[0.06em] text-subtle">
            Con varias etiquetas
          </legend>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
            <Opcion
              nombre="segmento-coincidencia"
              marcada={valor.coincidencia === "any"}
              onElegir={() => onChange({ ...valor, coincidencia: "any" })}
            >
              Chats con <strong className="font-medium">cualquiera</strong> de ellas
            </Opcion>
            <Opcion
              nombre="segmento-coincidencia"
              marcada={valor.coincidencia === "all"}
              onElegir={() => onChange({ ...valor, coincidencia: "all" })}
            >
              Chats con <strong className="font-medium">todas</strong> ellas
            </Opcion>
          </div>
        </fieldset>
      )}

      <label className="flex cursor-pointer items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={Boolean(valor.sinEntrante)}
          onChange={(e) => onChange({ ...valor, sinEntrante: e.target.checked })}
          className="mt-0.5 size-4 accent-[var(--primary)]"
        />
        <span>
          Incluir contactos que nunca han escrito
          <span className="block text-xs text-muted-foreground">
            Los de una lista de difusión importada. Entran por la etiqueta, sin importar las fechas.
          </span>
        </span>
      </label>

      {canales.length > 1 && (
        <Campo etiqueta="Numero de WhatsApp" htmlFor="segmento-canal" className="max-w-xs">
          <select
            id="segmento-canal"
            value={valor.canal ?? ""}
            onChange={(e) => onChange({ ...valor, canal: e.target.value || null })}
            className={ESTILO_CONTROL}
          >
            <option value="">Todos los numeros</option>
            {canales.map((c) => (
              <option key={c.id} value={c.id}>
                {c.number}
              </option>
            ))}
          </select>
        </Campo>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Button type="submit" disabled={buscando} aria-describedby={problema ? "segmento-problema" : undefined}>
          <Search aria-hidden />
          {buscando ? "Buscando..." : "Buscar chats"}
        </Button>
        <Button type="button" variant="ghost" onClick={onRestablecer} disabled={buscando}>
          Restablecer filtros
        </Button>
        {problema && (
          <p id="segmento-problema" role="alert" className="text-sm text-destructive">
            {problema}
          </p>
        )}
      </div>
    </form>
  );
}

/**
 * Elige una o varias etiquetas del negocio. El mismo dibujo que el selector de
 * /notas: todas en una lista con una marca en las elegidas.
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
    tags.length === 0
      ? "El negocio no tiene etiquetas"
      : elegidas.length === 0
        ? "Elige una o varias"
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
        aria-labelledby="segmento-etiquetas segmento-etiquetas-resumen"
        disabled={tags.length === 0}
        className={cn(ESTILO_CONTROL, "flex items-center justify-between gap-2 text-left")}
      >
        <span id="segmento-etiquetas-resumen" className="truncate">
          {resumen}
        </span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      </button>

      {abierto && tags.length > 0 && (
        <div
          role="menu"
          aria-label="Etiquetas del negocio"
          className="absolute left-0 top-10 z-40 max-h-72 w-full min-w-56 overflow-y-auto rounded-xl border border-border bg-popover py-1.5 shadow-lg"
        >
          {tags.map((t) => {
            const puesta = puestas.has(t.id);
            return (
              <button
                key={t.id}
                type="button"
                role="menuitemcheckbox"
                aria-checked={puesta}
                onClick={() => onChange(puesta ? elegidas.filter((id) => id !== t.id) : [...elegidas, t.id])}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-accent"
              >
                <span style={{ backgroundColor: t.color }} className="size-2.5 shrink-0 rounded-full" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-[14px]">{t.name}</span>
                {puesta && <Check className="size-4 shrink-0 text-primary" strokeWidth={2.4} aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
      {tags.length === 0 && (
        <p className="mt-1 text-xs text-muted-foreground">Se crean en Seguimiento.</p>
      )}
    </div>
  );
}

/** Las elegidas a la vista, con su boton para quitarlas: no hay que abrir la lista para saber que hay puesto. */
function EtiquetasElegidas({
  tags,
  elegidas,
  onQuitar,
}: {
  tags: Tag[];
  elegidas: string[];
  onQuitar: (id: string) => void;
}) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Etiquetas elegidas">
      {elegidas.map((id) => {
        const t = tags.find((x) => x.id === id);
        return (
          <li
            key={id}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary py-0.5 pl-2 pr-1 text-xs"
          >
            <span
              style={{ backgroundColor: t?.color ?? "#999999" }}
              className="size-2 shrink-0 rounded-full"
              aria-hidden
            />
            {t?.name ?? "Etiqueta borrada"}
            <button
              type="button"
              onClick={() => onQuitar(id)}
              className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label={`Quitar ${t?.name ?? "la etiqueta"}`}
            >
              <X className="size-3" aria-hidden />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Opcion({
  nombre,
  marcada,
  onElegir,
  children,
}: {
  nombre: string;
  marcada: boolean;
  onElegir: () => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2">
      <input type="radio" name={nombre} checked={marcada} onChange={onElegir} className="size-4 accent-[var(--primary)]" />
      <span>{children}</span>
    </label>
  );
}

const ESTILO_CONTROL =
  "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] text-foreground outline-none transition-colors focus-visible:border-ring disabled:opacity-50";

function Campo({
  etiqueta,
  htmlFor,
  className,
  children,
}: {
  etiqueta: string;
  htmlFor: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-1", className)}>
      <label htmlFor={htmlFor} className="block text-[11px] uppercase tracking-[0.06em] text-subtle">
        {etiqueta}
      </label>
      {children}
    </div>
  );
}
