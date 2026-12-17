"use client";

import { useActionState, useEffect, useMemo, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Layers, Plus, X } from "lucide-react";

import { crearColeccionAction, type ColeccionState } from "@/lib/actions/colecciones";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader, AdminToolbar } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import type { Product, ProductCollection } from "@/types";

const inicial: ColeccionState = {};

/**
 * Las colecciones: grupos de productos que arma el negocio para mostrar en su
 * tienda (Navidad, Mas vendidos, Promociones).
 *
 * Hasta el 14 de octubre de 2026 esta pantalla mostraba las categorias con
 * otro nombre y no dejaba crear nada (ClickUp de Adriana: "las colecciones no
 * tienen una logica clara"). Ahora la categoria -que ES el producto, una sola-
 * se elige en el producto, y aqui se arman los grupos, donde un producto puede
 * estar en varios.
 */
export function ColeccionesAdmin({
  businessId,
  colecciones,
  productos,
  puedeEditar,
  puedeCrear = puedeEditar,
}: {
  businessId: string;
  colecciones: ProductCollection[];
  productos: Product[];
  /** PUT_COLECCIONES: la fila dice "Editar" en vez de "Ver". */
  puedeEditar: boolean;
  /** POST_COLECCIONES (permisos v2). Sin pasarlo, lo mismo que puedeEditar. */
  puedeCrear?: boolean;
}) {
  const [creando, setCreando] = useState(false);
  const [query, setQuery] = useState("");
  const visibles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? colecciones.filter((c) => c.name.toLowerCase().includes(q)) : colecciones;
  }, [colecciones, query]);
  const publicados = useMemo(() => new Set(productos.filter((p) => p.published).map((p) => p.id)), [productos]);

  const crear = puedeCrear ? (
    <AdminButton onClick={() => setCreando(true)}>
      <Plus className="size-4" aria-hidden />
      Crear coleccion
    </AdminButton>
  ) : null;

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Colecciones"
        description="Grupos de productos que armas tu para mostrar en tu tienda: Navidad, Mas vendidos, Promociones. Un producto puede estar en varias. Lo que ES cada producto (su categoria) se elige en el producto."
        actions={colecciones.length > 0 ? crear : null}
        toolbar={
          colecciones.length > 0 ? (
            <AdminToolbar>
              <SearchInput
                placeholder="Buscar coleccion"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full sm:max-w-xs"
              />
            </AdminToolbar>
          ) : null
        }
      />

      {creando && <NuevaColeccion businessId={businessId} onCancel={() => setCreando(false)} />}

      {colecciones.length === 0 ? (
        !creando && (
          <AdminEmptyState
            icon={Layers}
            title="Todavia no tienes colecciones"
            description="Arma grupos como Navidad o Mas vendidos y elige que productos van en cada uno."
            action={crear}
          />
        )
      ) : visibles.length === 0 ? (
        <AdminEmptyState icon={Layers} title="Sin resultados" description="Prueba con otro nombre." />
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-border bg-background">
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Coleccion</TableHeaderCell>
                <TableHeaderCell>Productos</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell className="w-24" />
              </tr>
            </TableHead>
            <TableBody>
              {visibles.map((c) => {
                const enTienda = c.productIds.filter((id) => publicados.has(id)).length;
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Link href={`/admin/colecciones/${c.id}`} className="font-medium hover:underline">
                        {c.name}
                      </Link>
                      {c.description && (
                        <span className="block text-xs text-muted-foreground line-clamp-1">{c.description}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {c.productIds.length}
                      {c.productIds.length > 0 && enTienda < c.productIds.length && (
                        <span className="ml-1 text-xs text-muted-foreground">({enTienda} publicados)</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        tone={c.published ? "published" : "draft"}
                        label={c.published ? "Visible en la tienda" : "Oculta"}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/admin/colecciones/${c.id}`}
                        className="text-xs font-medium text-muted-foreground hover:text-foreground"
                      >
                        {puedeEditar ? "Editar" : "Ver"}
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </AdminScroll>
  );
}

function NuevaColeccion({ businessId, onCancel }: { businessId: string; onCancel: () => void }) {
  const router = useRouter();
  const [state, crear, creando] = useActionState(crearColeccionAction.bind(null, businessId), inicial);
  const [, startTransition] = useTransition();

  // Recien creada se abre para elegirle productos: una coleccion vacia no sirve de nada.
  useEffect(() => {
    if (state.coleccion) router.push(`/admin/colecciones/${state.coleccion.id}`);
  }, [state.coleccion, router]);

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => crear(datos));
  };

  return (
    <form onSubmit={enviar} className="mt-6 space-y-3 rounded-xl border border-border bg-background p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Nueva coleccion</h2>
        <button type="button" onClick={onCancel} aria-label="Cancelar" className="text-muted-foreground hover:text-foreground">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {state.error && <Alert variant="error">{state.error}</Alert>}
      <Input name="name" aria-label="Nombre de la coleccion" placeholder="Navidad, Mas vendidos, Promociones..." maxLength={80} autoFocus required className="admin-control h-10" />
      <Input name="description" aria-label="Descripcion" placeholder="Descripcion corta (opcional)" maxLength={500} className="admin-control h-10" />
      <div className="flex justify-end gap-2">
        <AdminButton type="button" variant="secondary" onClick={onCancel}>
          Cancelar
        </AdminButton>
        <AdminButton type="submit" loading={creando}>
          Crear y elegir productos
        </AdminButton>
      </div>
    </form>
  );
}
