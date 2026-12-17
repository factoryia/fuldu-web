"use client";

import { useEffect, useRef, useState } from "react";

import { cargarProductosAction } from "@/lib/actions/productos";
import { formatNumero } from "@/lib/format";
import { Input } from "@/components/ui/input";
import type { Product } from "@/types";

/**
 * Buscar un producto del catalogo por nombre o codigo (en el backend, pagina
 * de 8). Lo usan el traslado y la importacion para elegir un producto a mano.
 */
export function SelectorDeProducto({
  businessId,
  onElegir,
  etiqueta = "Buscar producto",
  excluir = [],
}: {
  businessId: string;
  onElegir: (p: Product) => void;
  etiqueta?: string;
  /** Los que ya estan elegidos: no se ofrecen otra vez. */
  excluir?: string[];
}) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Product[]>([]);
  const [cargando, setCargando] = useState(false);
  const pedido = useRef(0);

  useEffect(() => {
    const texto = q.trim();
    if (texto.length < 2) return;
    const n = ++pedido.current;
    const t = setTimeout(async () => {
      setCargando(true);
      const r = await cargarProductosAction(businessId, { q: texto }, { page: 0, size: 8 });
      if (n !== pedido.current) return;
      setCargando(false);
      setItems(r.ok ? r.pagina.items : []);
    }, 250);
    return () => clearTimeout(t);
  }, [q, businessId]);

  const visibles = q.trim().length < 2 ? [] : items.filter((p) => !excluir.includes(p.id));

  return (
    <div className="relative">
      <Input aria-label={etiqueta} placeholder={etiqueta} value={q} onChange={(e) => setQ(e.target.value)} />
      {q.trim().length >= 2 && (
        <ul
          role="listbox"
          aria-label="Productos encontrados"
          className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-border bg-background shadow-lg"
        >
          {cargando && visibles.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">Buscando…</li>}
          {!cargando && visibles.length === 0 && (
            <li className="px-3 py-2 text-sm text-muted-foreground">Ningun producto coincide.</li>
          )}
          {visibles.map((p) => (
            <li key={p.id} role="option" aria-selected={false}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-accent"
                onClick={() => {
                  onElegir(p);
                  setQ("");
                  setItems([]);
                }}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{p.title}</span>
                  <span className="font-mono text-xs text-muted-foreground">{p.sku}</span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {p.stockQuantity == null ? "sin control" : formatNumero(p.stockQuantity)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
