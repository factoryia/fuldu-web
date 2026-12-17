"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import type { ProductAttribute } from "@/types";

/** Los de la tarea de Adriana: uno por tipo de negocio, para que se entienda la idea. */
const EJEMPLOS: [string, string][] = [
  ["Ropa", "Talla → M · Color → Negro"],
  ["Champú", "Contenido → 400 ml · Aroma → Coco"],
  ["Alimentos", "Peso → 500 g · Sabor → Chocolate"],
  ["Accesorios", "Material → Acero inoxidable · Color → Dorado"],
];

/**
 * Los atributos libres del producto: Peso "500 g", Talla "M", Color "Negro"...
 * Cada negocio pone los suyos; los nombres que ya usa el catalogo salen como
 * sugerencia para que "Talla" no termine escrito de tres formas distintas.
 *
 * Viaja al servidor como JSON en un campo oculto (name="attributes").
 */
export function AtributosEditor({
  iniciales,
  nombresSugeridos,
  valoresSugeridos,
  error,
}: {
  iniciales: ProductAttribute[];
  nombresSugeridos: string[];
  valoresSugeridos: Record<string, string[]>;
  error?: string;
}) {
  const [filas, setFilas] = useState<ProductAttribute[]>(
    iniciales.length > 0 ? iniciales : [{ name: "", value: "" }],
  );

  const cambiar = (i: number, campo: keyof ProductAttribute, valor: string) =>
    setFilas((f) => f.map((x, j) => (j === i ? { ...x, [campo]: valor } : x)));
  const quitar = (i: number) => setFilas((f) => (f.length === 1 ? [{ name: "", value: "" }] : f.filter((_, j) => j !== i)));
  const usados = new Set(filas.map((f) => f.name.trim().toLowerCase()));
  const faltan = nombresSugeridos.filter((n) => !usados.has(n.toLowerCase())).slice(0, 8);

  return (
    <div className="space-y-3">
      <input type="hidden" name="attributes" value={JSON.stringify(filas)} />
      <datalist id="atributos-nombres">
        {nombresSugeridos.map((n) => (
          <option key={n} value={n} />
        ))}
      </datalist>

      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-2 text-xs font-medium text-muted-foreground">
        <span>Característica</span>
        <span>Valor</span>
        <span className="w-8" aria-hidden />
      </div>

      <ul className="space-y-2">
        {filas.map((f, i) => (
          <li key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] items-center gap-2">
            <Input
              aria-label={`Atributo ${i + 1}`}
              placeholder="Talla, Contenido, Aroma…"
              list="atributos-nombres"
              value={f.name}
              onChange={(e) => cambiar(i, "name", e.target.value)}
              className="admin-control h-10"
            />
            <Input
              aria-label={`Valor de ${f.name || `atributo ${i + 1}`}`}
              placeholder="M, 400 ml, Coco…"
              list={valoresSugeridos[f.name] ? `valores-${i}` : undefined}
              value={f.value}
              onChange={(e) => cambiar(i, "value", e.target.value)}
              className="admin-control h-10"
            />
            {valoresSugeridos[f.name] && (
              <datalist id={`valores-${i}`}>
                {valoresSugeridos[f.name].map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
            )}
            <button
              type="button"
              onClick={() => quitar(i)}
              aria-label={`Quitar ${f.name || `atributo ${i + 1}`}`}
              className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none hover:text-foreground">Ver ejemplos</summary>
        <ul className="mt-2 space-y-1 pl-1">
          {EJEMPLOS.map(([tipo, pares]) => (
            <li key={tipo}>
              <span className="font-medium text-foreground">{tipo}:</span> {pares}
            </li>
          ))}
        </ul>
      </details>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilas((f) => [...f, { name: "", value: "" }])}
          className="flex items-center gap-1 rounded-md border border-dashed border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <Plus className="size-3.5" aria-hidden /> Agregar atributo
        </button>
        {faltan.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() =>
              setFilas((f) => {
                const vacia = f.findIndex((x) => !x.name && !x.value);
                return vacia >= 0 ? f.map((x, j) => (j === vacia ? { name: n, value: "" } : x)) : [...f, { name: n, value: "" }];
              })
            }
            className="rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground hover:bg-secondary/80"
          >
            + {n}
          </button>
        ))}
      </div>
    </div>
  );
}
