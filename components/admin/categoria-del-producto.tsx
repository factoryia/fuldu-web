"use client";

import { useState, useTransition } from "react";

import { crearCategoriaAction } from "@/lib/actions/categorias";
import { idsConEseNombre } from "@/lib/categorias";
import { AdminButton } from "@/components/admin/admin-button";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { ProductCategoryNode } from "@/types";

const NUEVA = "__nueva__";
/** La que trae de su carga original y no esta en Tienda > Categorias. */
const HEREDADA = "__heredada__";

/**
 * La categoria y la subcategoria del producto, de las de Tienda > Categorias.
 * Antes la lista eran solo las que ya usaba algun producto: una subcategoria
 * recien creada no salia y no habia como ponerle el primero (Punto Hogar, 29
 * dic 2026). Se guarda el nombre de la subcategoria, o el de la principal.
 */
export function CategoriaDelProducto({
  businessId,
  inicial,
  inicialId = null,
  arbol,
}: {
  businessId: string;
  /** El nombre que tiene hoy el producto. */
  inicial: string;
  /** Cual es, si varias se llaman igual. */
  inicialId?: string | null;
  arbol: ProductCategoryNode[];
}) {
  const heredada = inicial.trim();
  const deEntrada = inicialId ?? idsConEseNombre(arbol, heredada)[0] ?? null;
  const [raices, setRaices] = useState(arbol);
  const [raizId, setRaizId] = useState(() => {
    const raiz = arbol.find((r) => r.id === deEntrada || r.children.some((h) => h.id === deEntrada));
    return raiz?.id ?? (heredada ? HEREDADA : "");
  });
  const [hijaId, setHijaId] = useState(() =>
    arbol.some((r) => r.children.some((h) => h.id === deEntrada)) ? deEntrada! : "",
  );
  /** Que se esta creando: una principal, o una subcategoria de la elegida. */
  const [creando, setCreando] = useState<"principal" | "subcategoria" | null>(null);
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const raiz = raices.find((r) => r.id === raizId) ?? null;
  const elegida = raiz?.children.find((h) => h.id === hijaId) ?? raiz;
  const valor = raizId === HEREDADA ? heredada : (elegida?.name ?? "");
  const repetida = elegida != null && idsConEseNombre(raices, elegida.name).length > 1;

  function crear() {
    const limpio = nombre.trim();
    if (!limpio) return;
    const padre = creando === "subcategoria" ? raizId : null;
    setError(null);
    start(async () => {
      const r = await crearCategoriaAction(businessId, { name: limpio, parentId: padre });
      const nueva = r.categoria;
      if (!nueva) {
        setError(r.error ?? "No se pudo crear la categoria.");
        return;
      }
      if (padre) {
        setRaices((rs) => rs.map((x) => (x.id === padre ? { ...x, children: [...x.children, nueva] } : x)));
        setHijaId(nueva.id);
      } else {
        setRaices((rs) => [...rs, nueva]);
        setRaizId(nueva.id);
        setHijaId("");
      }
      setCreando(null);
      setNombre("");
    });
  }

  return (
    <div className="space-y-3">
      <input type="hidden" name="category" value={valor} />
      {repetida && <input type="hidden" name="categoryId" value={elegida.id} />}
      <SelectNative
        id="category"
        value={raizId}
        onChange={(e) => {
          if (e.target.value === NUEVA) {
            setCreando("principal");
            return;
          }
          setCreando(null);
          setRaizId(e.target.value);
          setHijaId("");
        }}
      >
        <option value="">Sin categoria</option>
        {raizId === HEREDADA && <option value={HEREDADA}>{heredada} (de la carga original)</option>}
        {raices.map((r) => (
          <option key={r.id} value={r.id}>
            {r.name}
          </option>
        ))}
        <option value={NUEVA}>+ Nueva categoria...</option>
      </SelectNative>

      {raiz && (
        <div className="space-y-1.5">
          <label htmlFor="subcategory" className="text-sm font-medium">
            Subcategoria
          </label>
          <SelectNative
            id="subcategory"
            value={hijaId}
            onChange={(e) => {
              if (e.target.value === NUEVA) {
                setCreando("subcategoria");
                return;
              }
              setCreando(null);
              setHijaId(e.target.value);
            }}
          >
            <option value="">Sin subcategoria</option>
            {raiz.children.map((h) => (
              <option key={h.id} value={h.id}>
                {h.name}
              </option>
            ))}
            <option value={NUEVA}>+ Nueva subcategoria...</option>
          </SelectNative>
        </div>
      )}

      {creando && (
        <div className="space-y-2">
          <Input
            aria-label={creando === "principal" ? "Nombre de la categoria nueva" : "Nombre de la subcategoria nueva"}
            placeholder={creando === "principal" ? "Nombre de la categoria nueva" : `Subcategoria de ${raiz?.name}`}
            value={nombre}
            maxLength={100}
            autoFocus
            onChange={(e) => setNombre(e.target.value)}
            onKeyDown={(e) => {
              // Enter crea la categoria; sin esto guardaria el producto.
              if (e.key === "Enter") {
                e.preventDefault();
                crear();
              }
            }}
            className="admin-control h-10"
          />
          <div className="flex gap-2">
            <AdminButton type="button" size="sm" loading={pending} disabled={!nombre.trim()} onClick={crear}>
              Crear
            </AdminButton>
            <AdminButton type="button" size="sm" variant="secondary" onClick={() => setCreando(null)}>
              Cancelar
            </AdminButton>
          </div>
        </div>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
