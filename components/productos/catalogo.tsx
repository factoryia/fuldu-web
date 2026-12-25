"use client";

import { useState } from "react";
import Image from "next/image";
import { ShoppingBag, Plus, Upload, ExternalLink, Pencil, Trash2, Sparkles } from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import {
  borrarProductoAction,
  publicarProductoAction,
} from "@/lib/actions/productos";
import { formatCop } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { FormularioProducto } from "@/components/productos/formulario-producto";
import { ImportarCatalogo } from "@/components/productos/importar-catalogo";
import type { Product } from "@/types";

/**
 * El catalogo del negocio.
 *
 * Publicar y esconder se hace desde la lista, sin abrir nada: es lo que mas se
 * toca -se agota algo, vuelve a haber- y meterlo dentro de un formulario
 * convertiria un clic en cinco.
 */
export function Catalogo({
  businessId,
  slug,
  tiendaUrl = null,
  productos,
  puedeEditar,
}: {
  businessId: string;
  slug: string | null;
  /** Enlace real (e2b o /t). Si falta, se arma /t/<slug>. */
  tiendaUrl?: string | null;
  productos: Product[];
  puedeEditar: boolean;
}) {
  const [editando, setEditando] = useState<Product | null | "nuevo">(null);
  const [importando, setImportando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const publicados = productos.filter((p) => p.published).length;

  return (
    <>
      <PageHeader
        title="Productos"
        description={
          productos.length === 0
            ? "Tu catalogo, y la tienda que le mandas a un cliente."
            : `${productos.length} ${productos.length === 1 ? "producto" : "productos"} · ${publicados} en la tienda`
        }
        action={
          puedeEditar && productos.length > 0 ? (
            <div className="flex gap-2">
              <ButtonLink href="/admin/sitios" variant="secondary">
                <Sparkles className="size-4" aria-hidden />
                Crear sitio con IA
              </ButtonLink>
              <Button variant="secondary" onClick={() => setImportando(true)}>
                <Upload className="size-4" aria-hidden />
                Importar
              </Button>
              <Button onClick={() => setEditando("nuevo")}>
                <Plus className="size-4" aria-hidden />
                Nuevo producto
              </Button>
            </div>
          ) : null
        }
      />

      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}

      {slug && publicados > 0 && (
        <a
          href={tiendaUrl || `/t/${slug}`}
          target="_blank"
          rel="noreferrer"
          className="mb-4 inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm transition-colors hover:border-primary/40"
        >
          <ExternalLink className="size-4 text-muted-foreground" aria-hidden />
          Ver tu tienda
          <span className="max-w-[14rem] truncate text-muted-foreground">
            {(tiendaUrl || `mezzi.app/t/${slug}`).replace(/^https?:\/\//, "")}
          </span>
        </a>
      )}

      {productos.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Todavia no tienes productos"
          description="Crealos uno a uno, o sube un archivo con todos de una vez. El agente los usa para contestar por precio, y salen en tu tienda."
          action={
            puedeEditar ? (
              <div className="flex gap-2">
                <Button onClick={() => setEditando("nuevo")}>
                  <Plus className="size-4" aria-hidden />
                  Nuevo producto
                </Button>
                <Button variant="secondary" onClick={() => setImportando(true)}>
                  <Upload className="size-4" aria-hidden />
                  Importar un archivo
                </Button>
              </div>
            ) : null
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {productos.map((p) => (
            <li
              key={p.id}
              className="flex flex-col overflow-hidden rounded-xl border border-border bg-card"
            >
              <div className="relative aspect-[4/3] bg-muted">
                {p.imageUrl ? (
                  <Image
                    src={p.imageUrl}
                    alt={p.title}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <ShoppingBag className="size-8 text-subtle" aria-hidden />
                  </div>
                )}

                {!p.published && (
                  <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium">
                    Escondido
                  </span>
                )}
                {p.published && !p.available && (
                  <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium">
                    Agotado
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col p-3">
                <p className="text-sm font-medium">{p.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {p.sku}
                  {p.stockQuantity != null && (
                    <span className="ml-2">
                      {p.stockQuantity === 0 ? "Agotado" : `${p.stockQuantity} en inventario`}
                    </span>
                  )}
                </p>

                <p className="mt-2 text-sm">
                  {p.salePriceCents ? (
                    <>
                      <span className="font-medium">{formatCop(p.salePriceCents)}</span>
                      <span className="ml-2 text-muted-foreground line-through">
                        {formatCop(p.priceCents)}
                      </span>
                    </>
                  ) : (
                    <span className="font-medium">{formatCop(p.priceCents)}</span>
                  )}
                </p>

                {puedeEditar && (
                  <div className="mt-3 flex items-center gap-1.5 border-t border-border pt-3">
                    <Button variant="ghost" onClick={() => setEditando(p)}>
                      <Pencil className="size-3.5" aria-hidden />
                      Editar
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={async () => {
                        setError(null);
                        const r = await publicarProductoAction(businessId, p.id, !p.published);
                        if (r.error) setError(r.error);
                      }}
                    >
                      {p.published ? "Esconder" : "Publicar"}
                    </Button>

                    <Button
                      variant="ghost"
                      className="ml-auto text-danger"
                      onClick={async () => {
                        if (!(await confirmar({
                          titulo: `¿Borrar "${p.title}"?`,
                          detalle: "No se puede deshacer.",
                          accion: "Borrar producto",
                          peligro: true,
                        }))) return;
                        setError(null);
                        const r = await borrarProductoAction(businessId, p.id);
                        if (r.error) setError(r.error);
                      }}
                      aria-label={`Borrar ${p.title}`}
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {editando && (
        <FormularioProducto
          businessId={businessId}
          producto={editando === "nuevo" ? null : editando}
          onClose={() => setEditando(null)}
        />
      )}

      {importando && (
        <ImportarCatalogo businessId={businessId} onClose={() => setImportando(false)} />
      )}
    </>
  );
}
