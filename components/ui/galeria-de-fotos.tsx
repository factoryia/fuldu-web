"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Star, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { MAX_FOTO_MB, problemaDeLaFoto } from "@/components/ui/media-uploader";

export const MAX_FOTOS = 10;

type Foto =
  | { id: string; tipo: "guardada"; key: string; url: string | null }
  | { id: string; tipo: "nueva"; file: File; url: string };

/**
 * Las fotos de un producto: varias, en orden, y la primera es la principal
 * (la que sale en la tienda, en el feed de Meta y la que manda el agente).
 *
 * Hasta el 16 de octubre de 2026 un producto tenia una sola foto: Adriana
 * cargo el catalogo de Catalina Vivas en Body Shop y los productos con dos o
 * tres fotos quedaban con una.
 *
 * Viaja con el formulario como dos campos: "fotosOrden" -el orden final, con
 * "k:<clave>" para las que ya estaban y "n:<i>" para la i-esima nueva- y
 * "fotosNuevas", los archivos nuevos en ese orden. La accion de guardar los
 * sube despues de guardar el producto.
 */
export function GaleriaDeFotos({
  existentes = [],
  max = MAX_FOTOS,
  que = { singular: "Un producto", de: "del producto" },
}: {
  existentes?: { key: string; url: string | null }[];
  /** Cuantas caben. Productos 10; decoraciones y eventos 4 (Pachamama, 22 oct 2026). */
  max?: number;
  /** Para los textos: "Una decoracion puede tener hasta 4 fotos", "Fotos de la decoracion". */
  que?: { singular: string; de: string };
}) {
  const [fotos, setFotos] = useState<Foto[]>(() =>
    existentes.map((f) => ({ id: `k:${f.key}`, tipo: "guardada" as const, key: f.key, url: f.url })),
  );
  const [problemas, setProblemas] = useState<string[]>([]);
  const [encima, setEncima] = useState(false);
  const elegir = useRef<HTMLInputElement>(null);
  const viajan = useRef<HTMLInputElement>(null);

  const nuevas = useMemo(
    () => fotos.filter((f): f is Extract<Foto, { tipo: "nueva" }> => f.tipo === "nueva"),
    [fotos],
  );

  // Los archivos nuevos viajan en un input de verdad, en el mismo orden que
  // "n:<i>": asi el FormData del formulario los lleva sin trucos.
  useEffect(() => {
    if (!viajan.current || typeof DataTransfer === "undefined") return;
    const dt = new DataTransfer();
    nuevas.forEach((f) => dt.items.add(f.file));
    viajan.current.files = dt.files;
  }, [nuevas]);

  const orden = fotos.map((f) => (f.tipo === "guardada" ? `k:${f.key}` : `n:${nuevas.indexOf(f)}`));

  function agregar(files: FileList | File[] | null | undefined) {
    if (!files) return;
    const malas: string[] = [];
    const buenas: Foto[] = [];
    for (const file of Array.from(files)) {
      const p = problemaDeLaFoto(file);
      if (p) malas.push(`${file.name}: ${p}`);
      else buenas.push({ id: `n:${crypto.randomUUID()}`, tipo: "nueva", file, url: URL.createObjectURL(file) });
    }
    setFotos((actual) => {
      const caben = Math.max(0, max - actual.length);
      if (buenas.length > caben) malas.push(`${que.singular} puede tener hasta ${max} fotos: ${buenas.length - caben} no se agregaron.`);
      return [...actual, ...buenas.slice(0, caben)];
    });
    setProblemas(malas);
    if (elegir.current) elegir.current.value = "";
  }

  function quitar(id: string) {
    setFotos((actual) => {
      const f = actual.find((x) => x.id === id);
      if (f?.tipo === "nueva") URL.revokeObjectURL(f.url);
      return actual.filter((x) => x.id !== id);
    });
  }

  function principal(id: string) {
    setFotos((actual) => {
      const f = actual.find((x) => x.id === id);
      return f ? [f, ...actual.filter((x) => x.id !== id)] : actual;
    });
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name="fotosOrden" value={JSON.stringify(orden)} />
      <input ref={viajan} type="file" name="fotosNuevas" multiple className="hidden" tabIndex={-1} aria-hidden />

      {fotos.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5" aria-label={`Fotos ${que.de}`}>
          {fotos.map((f, i) => (
            <li key={f.id} className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted">
              {f.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.url} alt={`Foto ${i + 1}`} className="size-full object-cover" />
              ) : null}
              {i === 0 ? (
                <span className="absolute left-1.5 top-1.5 rounded-full bg-primary-solid px-2 py-0.5 text-[10px] font-medium text-primary-foreground">
                  Principal
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => principal(f.id)}
                  aria-label={`Hacer principal la foto ${i + 1}`}
                  className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-medium opacity-100 shadow-sm sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Star className="size-3" aria-hidden /> Principal
                </button>
              )}
              <button
                type="button"
                onClick={() => quitar(f.id)}
                aria-label={`Quitar la foto ${i + 1}`}
                className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-background/90 shadow-sm"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {fotos.length < max && (
        <div
          role="button"
          tabIndex={0}
          aria-label={`Agregar fotos ${que.de}`}
          onClick={() => elegir.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              elegir.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setEncima(true);
          }}
          onDragLeave={() => setEncima(false)}
          onDrop={(e) => {
            e.preventDefault();
            setEncima(false);
            agregar(e.dataTransfer.files);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors",
            encima ? "border-primary bg-primary/5" : "border-border bg-muted/40 hover:bg-muted",
          )}
        >
          <ImagePlus className="mb-2 size-5 text-muted-foreground" aria-hidden />
          <p className="text-sm font-medium">
            {fotos.length === 0 ? "Elige las fotos o arrastralas aqui" : "Agregar mas fotos"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Hasta {max} · JPG, PNG o WEBP · maximo {MAX_FOTO_MB} MB cada una. La primera es la principal.
          </p>
          <span className="mt-3 inline-flex h-8 items-center rounded-lg border border-border bg-background px-3 text-xs font-medium">
            Buscar archivos
          </span>
        </div>
      )}

      <input
        ref={elegir}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => agregar(e.target.files)}
      />

      {problemas.length > 0 && (
        <ul role="alert" className="space-y-0.5 text-xs text-destructive">
          {problemas.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
