"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package, Plus } from "lucide-react";

import { asociarProductosAction, retirarProductosAction } from "@/lib/actions/categorias";
import { buscarCategoria, filtrarProductos, rutaDeCategoria } from "@/lib/categorias";
import { formatCop } from "@/lib/format";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader, AdminToolbar } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import type { ProductCategoryNode, ProductoConCategoria } from "@/types";

/** Cuantas filas se pintan de una vez; lo demas se encuentra buscando o con "Ver mas". */
const DE_A = 100;

const cuantos = (n: number) => `${n} ${n === 1 ? "producto" : "productos"}`;

/**
 * Los productos de una categoria o subcategoria: verlos, asociar otros,
 * pasarlos a otra o retirarlos. Una principal muestra tambien los de sus
 * subcategorias, agrupados.
 */
export function CategoriaProductos({
  businessId,
  categoriaId,
  arbol,
  productos,
  puedeEditar,
}: {
  businessId: string;
  categoriaId: string;
  arbol: ProductCategoryNode[];
  productos: ProductoConCategoria[];
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [elegidos, setElegidos] = useState<ReadonlySet<string>>(new Set());
  const [asociando, setAsociando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const { categoria, principal } = buscarCategoria(arbol, categoriaId)!;
  const grupos = useMemo(() => {
    const vistos = filtrarProductos(productos, query);
    return [categoria, ...categoria.children].map((c) => ({
      categoria: c,
      productos: vistos.filter((p) => p.categoryId === c.id),
    }));
  }, [productos, query, categoria]);
  const ids = new Set([categoria.id, ...categoria.children.map((h) => h.id)]);
  const total = productos.filter((p) => p.categoryId && ids.has(p.categoryId)).length;
  const visibles = grupos.flatMap((g) => g.productos);
  // Solo cuenta lo que se ve: con una busqueda puesta, no se mueve nada escondido.
  const marcados = visibles.filter((p) => elegidos.has(p.id));

  function alternar(lista: string[], poner: boolean) {
    setElegidos((antes) => {
      const s = new Set(antes);
      for (const id of lista) {
        if (poner) s.add(id);
        else s.delete(id);
      }
      return s;
    });
  }

  function hacer(accion: () => Promise<{ error?: string }>, hecho: string) {
    setError(null);
    start(async () => {
      const r = await accion();
      if (r.error) {
        setError(r.error);
        router.refresh();
        return;
      }
      toast.success(hecho);
      setElegidos(new Set());
      setAsociando(false);
      router.refresh();
    });
  }

  function pasarA(destino: string) {
    hacer(
      () => asociarProductosAction(businessId, destino, marcados.map((p) => p.id)),
      `${cuantos(marcados.length)} ahora en ${rutaDeCategoria(arbol, destino)}.`,
    );
  }

  function retirar() {
    // Cada producto se retira de donde esta: con una principal abierta puede haber de varias subcategorias.
    const porCategoria = new Map<string, string[]>();
    for (const p of marcados) porCategoria.set(p.categoryId!, [...(porCategoria.get(p.categoryId!) ?? []), p.id]);
    hacer(async () => {
      for (const [id, lista] of porCategoria) {
        const r = await retirarProductosAction(businessId, id, lista);
        if (r.error) return r;
      }
      return {};
    }, `Retirados: ${cuantos(marcados.length)}.`);
  }

  const asociar = puedeEditar ? (
    <AdminButton onClick={() => setAsociando(true)}>
      <Plus className="size-4" aria-hidden />
      Asociar productos
    </AdminButton>
  ) : null;

  return (
    <AdminScroll className="space-y-5">
      <AdminPageHeader
        title={principal ? `${principal.name} > ${categoria.name}` : categoria.name}
        description={
          principal
            ? `${cuantos(total)} en esta subcategoria. Al retirar uno, queda en ${principal.name}.`
            : `${cuantos(total)}${categoria.children.length > 0 ? ", contando sus subcategorias" : ""}. Al retirar uno de aqui, queda sin categoria.`
        }
        backHref="/admin/categorias"
        backLabel="Volver a categorias"
        actions={total > 0 ? asociar : null}
        toolbar={
          total > 0 ? (
            <AdminToolbar>
              <SearchInput
                placeholder="Buscar por nombre, codigo o marca"
                aria-label="Buscar en la categoria"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full sm:max-w-xs"
              />
              {puedeEditar && marcados.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">{cuantos(marcados.length)}</span>
                  <SelectNative
                    aria-label="Pasar a otra categoria"
                    className="h-8 w-auto text-xs"
                    value=""
                    disabled={pending}
                    onChange={(e) => e.target.value && pasarA(e.target.value)}
                  >
                    <option value="">Pasar a...</option>
                    {arbol.flatMap((r) => [r, ...r.children]).map((c) => (
                      <option key={c.id} value={c.id}>
                        {rutaDeCategoria(arbol, c.id)}
                      </option>
                    ))}
                  </SelectNative>
                  <AdminButton variant="secondary" size="sm" loading={pending} onClick={retirar}>
                    Retirar
                  </AdminButton>
                </div>
              )}
            </AdminToolbar>
          ) : null
        }
      />

      {error && <Alert variant="error">{error}</Alert>}

      {total === 0 ? (
        <AdminEmptyState
          icon={Package}
          title="Todavia no tiene productos"
          description="Asocia los productos del catalogo que pertenecen a esta categoria, sin importar la que traian."
          action={asociar}
        />
      ) : visibles.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ningun producto coincide con la busqueda.</p>
      ) : (
        grupos
          .filter((g) => g.productos.length > 0)
          .map((g) => (
            <section key={g.categoria.id} aria-label={g.categoria.name} className="space-y-2">
              {categoria.children.length > 0 && (
                <h2 className="text-sm font-medium">
                  {g.categoria.id === categoria.id ? (
                    "Sin subcategoria"
                  ) : (
                    <Link href={`/admin/categorias/${g.categoria.id}`} className="hover:underline">
                      {g.categoria.name}
                    </Link>
                  )}{" "}
                  <span className="text-xs font-normal text-muted-foreground">{g.productos.length}</span>
                </h2>
              )}
              <ListaDeProductos
                productos={g.productos}
                elegidos={elegidos}
                onAlternar={puedeEditar ? alternar : undefined}
              />
            </section>
          ))
      )}

      {asociando && (
        <AsociarProductos
          titulo={rutaDeCategoria(arbol, categoria.id)!}
          productos={productos.filter((p) => p.categoryId !== categoria.id)}
          arbol={arbol}
          pending={pending}
          error={error}
          onCerrar={() => setAsociando(false)}
          onAsociar={(lista) =>
            hacer(
              () => asociarProductosAction(businessId, categoria.id, lista),
              `${cuantos(lista.length)} ahora en ${categoria.name}.`,
            )
          }
        />
      )}
    </AdminScroll>
  );
}

/** Elegir del catalogo entero lo que va en la categoria; se ve donde esta hoy cada uno. */
function AsociarProductos({
  titulo,
  productos,
  arbol,
  pending,
  error,
  onCerrar,
  onAsociar,
}: {
  titulo: string;
  productos: ProductoConCategoria[];
  arbol: ProductCategoryNode[];
  pending: boolean;
  error: string | null;
  onCerrar: () => void;
  onAsociar: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [elegidos, setElegidos] = useState<ReadonlySet<string>>(new Set());
  const visibles = useMemo(() => filtrarProductos(productos, query), [productos, query]);

  return (
    <Dialog
      title={`Asociar productos a ${titulo}`}
      description="Cada producto esta en una sola categoria: al asociarlo aqui sale de la que tenia."
      size="xl"
      onClose={onCerrar}
      footer={
        <div className="flex items-center justify-end gap-2">
          <AdminButton variant="secondary" onClick={onCerrar}>
            Cancelar
          </AdminButton>
          <AdminButton loading={pending} disabled={elegidos.size === 0} onClick={() => onAsociar([...elegidos])}>
            Asociar {elegidos.size > 0 ? cuantos(elegidos.size) : ""}
          </AdminButton>
        </div>
      }
    >
      <div className="space-y-3">
        {error && <Alert variant="error">{error}</Alert>}
        <SearchInput
          placeholder="Buscar por nombre, codigo, marca o categoria"
          aria-label="Buscar en el catalogo"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {visibles.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ningun producto coincide con la busqueda.</p>
        ) : (
          <ListaDeProductos
            key={query}
            productos={visibles}
            elegidos={elegidos}
            onAlternar={(ids, poner) =>
              setElegidos((antes) => {
                const s = new Set(antes);
                for (const id of ids) {
                  if (poner) s.add(id);
                  else s.delete(id);
                }
                return s;
              })
            }
            dondeEsta={(p) =>
              (p.categoryId && rutaDeCategoria(arbol, p.categoryId)) ||
              (p.category ? `${p.category} (de la carga original)` : "Sin categoria")
            }
          />
        )}
      </div>
    </Dialog>
  );
}

function ListaDeProductos({
  productos,
  elegidos,
  onAlternar,
  dondeEsta,
}: {
  productos: ProductoConCategoria[];
  elegidos: ReadonlySet<string>;
  /** Sin permiso de editar no hay casillas. */
  onAlternar?: (ids: string[], poner: boolean) => void;
  dondeEsta?: (p: ProductoConCategoria) => string;
}) {
  const [tope, setTope] = useState(DE_A);
  const ids = productos.map((p) => p.id);
  const marcados = ids.filter((id) => elegidos.has(id)).length;
  return (
    <div className="rounded-xl border border-border bg-card">
      {onAlternar && (
        <label className="flex items-center gap-3 border-b border-border px-4 py-2 text-xs text-muted-foreground">
          <Checkbox
            checked={marcados === ids.length}
            indeterminate={marcados > 0 && marcados < ids.length}
            onChange={() => onAlternar(ids, marcados < ids.length)}
          />
          Elegir {ids.length === 1 ? "el producto" : `los ${ids.length}`}
        </label>
      )}
      <ul className="divide-y divide-border">
        {productos.slice(0, tope).map((p) => (
          <li key={p.id}>
            <label className="flex items-center gap-3 px-4 py-2.5">
              {onAlternar && (
                <Checkbox
                  aria-label={`Elegir ${p.title}`}
                  checked={elegidos.has(p.id)}
                  onChange={() => onAlternar([p.id], !elegidos.has(p.id))}
                />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{p.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {[p.sku, p.brand, p.published ? null : "oculto", dondeEsta?.(p)].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatCop(p.priceCents)}</span>
            </label>
          </li>
        ))}
      </ul>
      {productos.length > tope && (
        <div className="border-t border-border p-2 text-center">
          <AdminButton type="button" variant="ghost" size="sm" onClick={() => setTope((t) => t + DE_A)}>
            Ver mas ({productos.length - tope})
          </AdminButton>
        </div>
      )}
    </div>
  );
}
