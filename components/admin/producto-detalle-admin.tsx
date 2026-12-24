"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Pencil, ShoppingBag, Trash2 } from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import { toast } from "@/lib/toast";
import { borrarProductoAction } from "@/lib/actions/productos";
import { inventarioDeProducto } from "@/lib/admin/catalogo";
import { descripcionAHtml } from "@/lib/descripcion-producto";
import { kilos } from "@/lib/envios";
import { formatCop } from "@/lib/format";
import { textoDeStock } from "@/lib/productos-ficha";
import { cn } from "@/lib/utils";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { useRutaDeProductos } from "@/components/admin/use-ruta-de-productos";
import { AdminScroll } from "@/components/admin/admin-scroll";
import {
  InventarioDelProducto,
  type InventarioDeLaFicha,
} from "@/components/admin/inventario/inventario-del-producto";
import { FichaDelKitAdmin } from "@/components/admin/ficha-del-kit";
import { StatusBadge } from "@/components/ui/status-badge";
import type { FichaDelKit } from "@/lib/api";
import { Tabs } from "@/components/ui/tabs";
import { PRODUCT_UNIT_LABEL, type Product } from "@/types";

export function ProductoDetalleAdmin({
  businessId,
  producto,
  puedeEditar,
  inventario,
  kit,
}: {
  businessId: string;
  producto: Product;
  puedeEditar: boolean;
  /** La seccion de inventario; sin GET_INVENTARIO no viene y se ve lo de siempre. */
  inventario?: InventarioDeLaFicha | null;
  /** Si es un kit o combo (V307): su composicion; null si es un producto normal. */
  kit?: FichaDelKit | null;
}) {
  const router = useRouter();
  const rutaDeLaLista = useRutaDeProductos(businessId);
  const estado = inventarioDeProducto(producto);

  async function eliminar() {
    if (!(await confirmar({
      titulo: `¿Eliminar "${producto.title}"?`,
      detalle: "No se puede deshacer.",
      accion: "Eliminar producto",
      peligro: true,
    }))) return;
    const r = await borrarProductoAction(businessId, producto.id);
    if (r.error) {
      toast.error(r.error);
      return;
    }
    router.push(rutaDeLaLista);
    router.refresh();
  }

  const fotos = producto.images?.length
    ? producto.images
    : producto.imageUrl
      ? [{ key: "principal", url: producto.imageUrl }]
      : [];
  const [vista, setVista] = useState("resumen");
  const [enGrande, setEnGrande] = useState(0);
  const grande = fotos[enGrande]?.url ?? null;
  // Con el formato del editor, ya limpio; la de antes del editor, en renglones.
  const descripcion = descripcionAHtml(producto.description);
  // El modo de uso sale del mismo editor: igual que la descripcion.
  const modoDeUso = descripcionAHtml(producto.usageInstructions);
  const fichaTecnica = descripcionAHtml(producto.technicalSheet);

  return (
    <AdminScroll>
      <AdminPageHeader
        backHref={rutaDeLaLista}
        backLabel="Productos"
        title={producto.title}
        actions={
          puedeEditar ? (
            <>
              <Link href={`/admin/productos/${producto.id}/editar`}>
                <AdminButton variant="secondary">
                  <Pencil className="size-4" aria-hidden />
                  Editar
                </AdminButton>
              </Link>
              <AdminButton variant="danger" type="button" onClick={eliminar}>
                <Trash2 className="size-4" aria-hidden />
                Eliminar
              </AdminButton>
            </>
          ) : null
        }
      />

      <div className="mt-6 flex flex-col gap-6 lg:flex-row">
        <div className="w-full max-w-xs space-y-2">
          <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-muted">
            {grande ? (
              <Image src={grande} alt={producto.title} fill unoptimized className="object-cover" />
            ) : (
              <ShoppingBag className="absolute inset-0 m-auto size-10 text-subtle" aria-hidden />
            )}
          </div>
          {fotos.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {fotos.map((f, i) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setEnGrande(i)}
                  aria-label={`Ver foto ${i + 1}`}
                  className={cn(
                    "relative size-14 overflow-hidden rounded-md border",
                    i === enGrande ? "border-primary ring-2 ring-primary/30" : "border-border",
                  )}
                >
                  {f.url && <Image src={f.url} alt="" fill unoptimized className="object-cover" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <StatusBadge tone={estado.tone} label={estado.label} />
          <p className="text-2xl font-semibold">
            {producto.salePriceCents ? formatCop(producto.salePriceCents) : formatCop(producto.priceCents)}
            {producto.unit && producto.unit !== "UNIDAD" && (
              <span className="text-base font-normal text-muted-foreground"> / {producto.unitShort}</span>
            )}
          </p>
          {producto.salePriceCents && (
            <p className="text-sm text-muted-foreground line-through">{formatCop(producto.priceCents)}</p>
          )}
          <p className="text-sm text-muted-foreground">Codigo: {producto.sku}</p>
          {producto.category && <p className="text-sm text-muted-foreground">Categoria: {producto.category}</p>}
          {producto.brand && <p className="text-sm text-muted-foreground">Marca: {producto.brand}</p>}
          <p className="text-sm text-muted-foreground">
            {producto.published ? "Publicado en tienda" : "Oculto en tienda"} ·{" "}
            {producto.available ? "Disponible" : "Agotado"}
          </p>
        </div>
      </div>

      <div className="mt-8">
        <Tabs
          tabs={[
            { id: "resumen", label: "Resumen" },
            { id: "fotos", label: `Fotos (${fotos.length})` },
            ...(kit ? [{ id: "kit", label: kit.tipo === "COMBO" ? "Combo" : "Kit" }] : []),
            { id: "inventario", label: "Inventario" },
          ]}
          active={vista}
          onChange={setVista}
        />

        {vista === "resumen" && (
          <div className="mt-6 max-w-2xl space-y-4 text-sm">
            {descripcion ? (
              <div
                className="descripcion-producto text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: descripcion }}
              />
            ) : (
              <p className="text-muted-foreground">Sin descripcion todavia.</p>
            )}
            {producto.attributes?.length > 0 && (
              <dl className="grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-1">
                {producto.attributes.map((a) => (
                  <div key={`${a.name}=${a.value}`} className="contents">
                    <dt className="text-muted-foreground">{a.name}</dt>
                    <dd>{a.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {/* Lo que el agente explica si un cliente pregunta como se usa (V224). La tienda no lo muestra. */}
            <div className="space-y-1">
              <p className="font-medium">Modo de uso</p>
              {modoDeUso ? (
                <div
                  className="descripcion-producto text-muted-foreground"
                  dangerouslySetInnerHTML={{ __html: modoDeUso }}
                />
              ) : (
                <p className="text-muted-foreground">
                  Sin modo de uso: si un cliente pregunta como se usa, el agente no lo explica.
                </p>
              )}
            </div>
            {/* Lo que el agente usa si preguntan por las caracteristicas (V342). La tienda no la muestra. */}
            <div className="space-y-1">
              <p className="font-medium">Ficha técnica</p>
              {fichaTecnica ? (
                <div
                  className="descripcion-producto text-muted-foreground"
                  dangerouslySetInnerHTML={{ __html: fichaTecnica }}
                />
              ) : (
                <p className="text-muted-foreground">Sin ficha técnica.</p>
              )}
              {producto.technicalSheetFile &&
                (producto.technicalSheetFile.url ? (
                  <a
                    href={producto.technicalSheetFile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-primary hover:underline"
                  >
                    {producto.technicalSheetFile.name}
                  </a>
                ) : (
                  <p className="text-muted-foreground">{producto.technicalSheetFile.name}</p>
                ))}
            </div>
          </div>
        )}

        {vista === "fotos" && (
          <div className="mt-6 space-y-3">
            {fotos.length === 0 ? (
              <p className="text-sm text-muted-foreground">Este producto no tiene fotos.</p>
            ) : (
              <ul className="grid max-w-3xl grid-cols-3 gap-3 sm:grid-cols-5">
                {fotos.map((f, i) => (
                  <li key={f.key} className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted">
                    {f.url && <Image src={f.url} alt={`Foto ${i + 1}`} fill unoptimized className="object-cover" />}
                    {i === 0 && (
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-primary-solid px-2 py-0.5 text-[10px] font-medium text-primary-foreground">
                        Principal
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {puedeEditar && (
              <Link href={`/admin/productos/${producto.id}/editar`} className="text-sm text-primary hover:underline">
                Agregar, quitar u ordenar fotos
              </Link>
            )}
          </div>
        )}

        {vista === "kit" && kit && <FichaDelKitAdmin kit={kit} />}

        {vista === "inventario" && kit && (
          <p className="mt-6 max-w-2xl text-sm text-muted-foreground">
            Un {kit.tipo === "COMBO" ? "combo" : "kit"} no tiene existencias propias: sus unidades salen de las de sus
            componentes, sede por sede. Las entradas, salidas y traslados se registran en cada componente.
          </p>
        )}

        {vista === "inventario" && inventario && !kit && (
          <InventarioDelProducto businessId={businessId} producto={producto} inventario={inventario} />
        )}

        {vista === "inventario" && (
          <dl className="mt-6 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {!inventario && (
              <>
                <dt className="text-muted-foreground">Stock</dt>
                <dd>{textoDeStock(producto.stockQuantity, producto.unitShort ?? "und", producto.unit ?? "UNIDAD")}</dd>
              </>
            )}
            <dt className="text-muted-foreground">Se vende</dt>
            <dd>{PRODUCT_UNIT_LABEL[producto.unit ?? "UNIDAD"]}</dd>
            <dt className="text-muted-foreground">Peso para el envio</dt>
            <dd>{producto.weightGrams == null ? "Sin peso" : kilos(producto.weightGrams)}</dd>
            <dt className="text-muted-foreground">Disponible</dt>
            <dd>{producto.available ? "Si" : "No"}</dd>
            <dt className="text-muted-foreground">En la tienda</dt>
            <dd>{producto.published ? "Publicado" : "Oculto"}</dd>
          </dl>
        )}
      </div>
    </AdminScroll>
  );
}
