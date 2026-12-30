"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FolderTree, Plus, Trash2 } from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import {
  borrarCategoriaAction,
  crearCategoriaAction,
  guardarCategoriaAction,
} from "@/lib/actions/categorias";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader, AdminToolbar } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import type { ProductCategoryNode } from "@/types";

/**
 * Arbol de categorias del catalogo: raices y, bajo cada una, hojas (Base,
 * Contorno bajo Maquillaje). Lo que se elige en el producto es la hoja (o la
 * raiz si no tiene hijos).
 */
export function CategoriasAdmin({
  businessId,
  categorias,
  puedeEditar,
}: {
  businessId: string;
  categorias: ProductCategoryNode[];
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [creando, setCreando] = useState<{ parentId: string | null } | null>(null);
  const [pending, start] = useTransition();

  const visibles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categorias;
    return categorias
      .map((raiz) => {
        const kids = raiz.children.filter((h) => h.name.toLowerCase().includes(q));
        if (raiz.name.toLowerCase().includes(q) || kids.length > 0) {
          return { ...raiz, children: kids.length > 0 ? kids : raiz.children };
        }
        return null;
      })
      .filter((c): c is ProductCategoryNode => c != null);
  }, [categorias, query]);

  function crear(name: string, parentId: string | null) {
    setError(null);
    start(async () => {
      const r = await crearCategoriaAction(businessId, { name, parentId });
      if (r.error) {
        setError(r.error);
        return;
      }
      setCreando(null);
      router.refresh();
    });
  }

  function renombrar(id: string, name: string, parentId: string | null) {
    setError(null);
    start(async () => {
      const r = await guardarCategoriaAction(businessId, id, { name, parentId });
      if (r.error) {
        setError(r.error);
        return;
      }
      router.refresh();
    });
  }

  async function borrar(id: string) {
    if (!(await confirmar({
      titulo: "¿Borrar esta categoría?",
      detalle: "Los productos conservan el texto, pero dejan de estar enlazados.",
      accion: "Borrar categoría",
      peligro: true,
    }))) {
      return;
    }
    setError(null);
    start(async () => {
      const r = await borrarCategoriaAction(businessId, id);
      if (r.error) {
        setError(r.error);
        return;
      }
      router.refresh();
    });
  }

  const crearRaiz = puedeEditar ? (
    <AdminButton onClick={() => setCreando({ parentId: null })}>
      <Plus className="size-4" aria-hidden />
      Nueva categoria
    </AdminButton>
  ) : null;

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Categorias"
        description="Organiza el catalogo en categorias y subcategorias (por ejemplo Maquillaje → Base, Contorno). Entra a una para asociar, cambiar o retirar sus productos."
        actions={categorias.length > 0 ? crearRaiz : null}
        toolbar={
          categorias.length > 0 ? (
            <AdminToolbar>
              <SearchInput
                placeholder="Buscar categoria"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full sm:max-w-xs"
              />
            </AdminToolbar>
          ) : null
        }
      />

      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}

      {categorias.length === 0 ? (
        <AdminEmptyState
          icon={FolderTree}
          title="Todavia no tienes categorias"
          description="Crea categorias principales y, debajo, las subcategorias que vera el cliente en el sidebar."
          action={crearRaiz}
        />
      ) : visibles.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ninguna categoria coincide con la busqueda.</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {visibles.map((raiz) => (
            <li key={raiz.id} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <NombreEditable
                  nombre={raiz.name}
                  disabled={!puedeEditar || pending}
                  onSave={(n) => renombrar(raiz.id, n, null)}
                />
                <ProductosDe categoria={raiz} />
                <div className="ml-auto flex gap-2">
                  {puedeEditar && (
                    <>
                      <AdminButton
                        variant="secondary"
                        size="sm"
                        onClick={() => setCreando({ parentId: raiz.id })}
                      >
                        <Plus className="size-3.5" aria-hidden />
                        Subcategoria
                      </AdminButton>
                      {raiz.children.length === 0 && (
                        <AdminButton
                          variant="ghost"
                          size="sm"
                          onClick={() => borrar(raiz.id)}
                          aria-label={`Borrar ${raiz.name}`}
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </AdminButton>
                      )}
                    </>
                  )}
                </div>
              </div>
              {raiz.children.length > 0 && (
                <ul className="mt-3 space-y-2 border-l border-border pl-4">
                  {raiz.children.map((h) => (
                    <li key={h.id} className="flex flex-wrap items-center gap-2">
                      <NombreEditable
                        nombre={h.name}
                        disabled={!puedeEditar || pending}
                        onSave={(n) => renombrar(h.id, n, raiz.id)}
                      />
                      <ProductosDe categoria={h} />
                      {puedeEditar && (
                        <AdminButton
                          variant="ghost"
                          size="sm"
                          className="ml-auto"
                          onClick={() => borrar(h.id)}
                          aria-label={`Borrar ${h.name}`}
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                        </AdminButton>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      {creando && (
        <Dialog
          title={creando.parentId ? "Nueva subcategoria" : "Nueva categoria"}
          description={
            creando.parentId
              ? "Quedara bajo la categoria principal elegida."
              : "Categoria principal del catalogo (Maquillaje, Cabello...)."
          }
          onClose={() => setCreando(null)}
        >
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const name = String(fd.get("name") ?? "").trim();
              if (!name) return;
              crear(name, creando.parentId);
            }}
          >
            <Field label="Nombre" htmlFor="name">
              <Input id="name" name="name" required maxLength={100} autoFocus placeholder="Base" />
            </Field>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <AdminButton type="button" variant="secondary" onClick={() => setCreando(null)}>
                Cancelar
              </AdminButton>
              <AdminButton type="submit" loading={pending}>
                Crear
              </AdminButton>
            </div>
          </form>
        </Dialog>
      )}
    </AdminScroll>
  );
}

function ProductosDe({ categoria }: { categoria: ProductCategoryNode }) {
  return (
    <Link
      href={`/admin/categorias/${categoria.id}`}
      aria-label={`Ver los productos de ${categoria.name}`}
      className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
    >
      {categoria.products} {categoria.products === 1 ? "producto" : "productos"}
    </Link>
  );
}

function NombreEditable({
  nombre,
  disabled,
  onSave,
}: {
  nombre: string;
  disabled?: boolean;
  onSave: (nombre: string) => void;
}) {
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState(nombre);

  if (!editando) {
    return (
      <button
        type="button"
        className="text-sm font-medium hover:underline disabled:no-underline"
        disabled={disabled}
        onClick={() => {
          setValor(nombre);
          setEditando(true);
        }}
      >
        {nombre}
      </button>
    );
  }

  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const n = valor.trim();
        if (!n || n === nombre) {
          setEditando(false);
          return;
        }
        onSave(n);
        setEditando(false);
      }}
    >
      <Input
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        className="h-8 w-48"
        maxLength={100}
        autoFocus
        onBlur={() => setEditando(false)}
      />
    </form>
  );
}
