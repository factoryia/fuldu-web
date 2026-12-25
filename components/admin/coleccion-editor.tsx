"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Trash2 } from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import { borrarColeccionAction, guardarColeccionAction } from "@/lib/actions/colecciones";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import type { Product, ProductCollection } from "@/types";

const sinTildes = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Una coleccion: su nombre, si se ve en la tienda y que productos lleva.
 *
 * Los productos se marcan de la lista del catalogo; los elegidos van arriba,
 * en el orden en que se marcaron, que es el orden en que salen en la tienda.
 */
export function ColeccionEditor({
  businessId,
  coleccion,
  productos,
  puedeEditar,
  puedeBorrar = puedeEditar,
}: {
  businessId: string;
  coleccion: ProductCollection;
  productos: Product[];
  /** PUT_COLECCIONES: nombre, descripcion, productos y si se publica. */
  puedeEditar: boolean;
  /** DELETE_COLECCIONES (permisos v2). Sin pasarlo, lo mismo que puedeEditar. */
  puedeBorrar?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(coleccion.name);
  const [description, setDescription] = useState(coleccion.description);
  const [published, setPublished] = useState(coleccion.published);
  const [elegidos, setElegidos] = useState<string[]>(coleccion.productIds);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startGuardar] = useTransition();
  const [borrando, startBorrar] = useTransition();

  const porId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  const q = sinTildes(query.trim());
  const resto = productos
    .filter((p) => !elegidos.includes(p.id))
    .filter((p) => !q || sinTildes(`${p.title} ${p.category ?? ""} ${p.brand ?? ""}`).includes(q));

  const alternar = (id: string) =>
    setElegidos((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));

  const guardar = () =>
    startGuardar(async () => {
      setError(null);
      const r = await guardarColeccionAction(businessId, coleccion.id, { name, description, published, productIds: elegidos });
      if (r.error) {
        setError(r.error);
        return;
      }
      toast.success("Coleccion guardada.");
      router.push("/admin/colecciones");
      router.refresh();
    });

  const borrar = async () => {
    if (!(await confirmar({
      titulo: `¿Borrar la colección "${coleccion.name}"?`,
      detalle: "Los productos no se borran.",
      accion: "Borrar colección",
      peligro: true,
    }))) return;
    startBorrar(async () => {
      const r = await borrarColeccionAction(businessId, coleccion.id);
      if (r.error) {
        setError(r.error);
        return;
      }
      toast.success("Coleccion borrada.");
      router.push("/admin/colecciones");
      router.refresh();
    });
  };

  return (
    <AdminScroll>
      <Link href="/admin/colecciones" className="mb-3 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" aria-hidden /> Colecciones
      </Link>
      <AdminPageHeader
        title={coleccion.name}
        actions={
          puedeEditar || puedeBorrar ? (
            <>
              {puedeBorrar && (
                <AdminButton variant="secondary" onClick={borrar} loading={borrando}>
                  <Trash2 className="size-4" aria-hidden />
                  Borrar
                </AdminButton>
              )}
              {puedeEditar && (
                <AdminButton onClick={guardar} loading={guardando}>
                  Guardar
                </AdminButton>
              )}
            </>
          ) : null
        }
      />

      {error && (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-4">
          <Field label="Nombre" htmlFor="name">
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} disabled={!puedeEditar} className="admin-control h-10" />
          </Field>
          <Field label="Descripcion" htmlFor="description" hint="Opcional. Sale en la tienda debajo del nombre.">
            <Input id="description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} disabled={!puedeEditar} className="admin-control h-10" />
          </Field>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
              disabled={!puedeEditar}
              className="mt-0.5 size-4 accent-[var(--primary)]"
            />
            <span>
              <span className="block text-sm">Visible en la tienda</span>
              <span className="block text-xs text-muted-foreground">
                Oculta, la armas con calma y nadie la ve hasta que la publiques.
              </span>
            </span>
          </label>
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-sm font-medium">
              Productos de la coleccion <span className="text-muted-foreground">({elegidos.length})</span>
            </p>
            <p className="text-xs text-muted-foreground">Salen en la tienda en este orden.</p>
          </div>
          {elegidos.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">
              Todavia no tiene productos: marcalos en la lista de abajo.
            </p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {elegidos.map((id) => (
                <FilaProducto key={id} producto={porId.get(id)} elegido onClick={() => puedeEditar && alternar(id)} />
              ))}
            </ul>
          )}

          <SearchInput
            placeholder="Buscar en el catalogo"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full"
          />
          <ul className="max-h-80 divide-y divide-border overflow-y-auto rounded-lg border border-border">
            {resto.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-muted-foreground">
                {productos.length === 0 ? "Tu catalogo esta vacio." : "No hay mas productos que coincidan."}
              </li>
            ) : (
              resto.map((p) => <FilaProducto key={p.id} producto={p} onClick={() => puedeEditar && alternar(p.id)} />)
            )}
          </ul>
        </div>
      </div>
    </AdminScroll>
  );
}

function FilaProducto({ producto, elegido = false, onClick }: { producto?: Product; elegido?: boolean; onClick: () => void }) {
  if (!producto) return null;
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        aria-pressed={elegido}
        className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-accent"
      >
        <span
          className={cn(
            "flex size-4 shrink-0 items-center justify-center rounded border",
            elegido ? "border-primary bg-primary-solid text-primary-foreground" : "border-border",
          )}
        >
          {elegido && <Check className="size-3" aria-hidden />}
        </span>
        <span className="min-w-0 flex-1 truncate">{producto.title}</span>
        <span className="shrink-0 text-xs text-muted-foreground">
          {[producto.category, producto.published ? null : "oculto"].filter(Boolean).join(" · ")}
        </span>
      </button>
    </li>
  );
}
