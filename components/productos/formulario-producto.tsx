"use client";

import { useActionState, useEffect } from "react";

import { guardarProductoAction, type ProductoState } from "@/lib/actions/productos";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Product } from "@/types";

const inicial: ProductoState = {};

/** Los centavos del backend, como los escribe una persona. */
function aPesos(cents: number | null): string {
  if (cents == null) return "";
  return new Intl.NumberFormat("es-CO").format(cents / 100);
}

/**
 * Crear o editar un producto.
 *
 * Los campos son los del catalogo de Meta, no unos nuestros: el dia que se
 * quiera publicar en WhatsApp o Instagram Shopping es exportar, no rehacer.
 */
export function FormularioProducto({
  businessId,
  producto,
  onClose,
}: {
  businessId: string;
  producto: Product | null;
  onClose: () => void;
}) {
  const [state, guardar, guardando] = useActionState(
    guardarProductoAction.bind(null, businessId, producto?.id ?? null),
    inicial,
  );

  useEffect(() => {
    if (state.guardadoAt) onClose();
  }, [state.guardadoAt, onClose]);

  return (
    <Dialog
      title={producto ? "Editar producto" : "Nuevo producto"}
      description={
        producto
          ? "Los cambios salen en la tienda y en lo que contesta el agente."
          : "Nace publicado. Si todavia no quieres ensenarlo, escondelo desde la lista."
      }
      onClose={onClose}
      size="lg"
    >
      <form action={guardar} className="space-y-4">
        {state.error && <Alert variant="error">{state.error}</Alert>}

        <Field label="Nombre" htmlFor="title" error={state.fieldErrors?.title}>
          <Input
            name="title"
            autoFocus
            placeholder="Casa Space Luxury"
            defaultValue={producto?.title ?? ""}
          />
        </Field>

        <Field
          label="Descripcion"
          htmlFor="description"
          hint="Lo que el agente le cuenta al cliente cuando pregunta por este producto."
        >
          <textarea
            id="description"
            name="description"
            rows={3}
            placeholder="Hasta 25 personas, piscina y zona BBQ."
            defaultValue={producto?.description ?? ""}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Precio"
            htmlFor="priceCents"
            hint="En pesos. Escribelo como quieras: 50.000 o 50000."
            error={state.fieldErrors?.priceCents}
          >
            <Input
              name="priceCents"
              inputMode="numeric"
              placeholder="50.000"
              defaultValue={aPesos(producto?.priceCents ?? null)}
            />
          </Field>

          <Field
            label="Precio de oferta"
            htmlFor="salePriceCents"
            hint="Opcional, y tiene que ser menor que el precio."
            error={state.fieldErrors?.salePriceCents}
          >
            <Input
              name="salePriceCents"
              inputMode="numeric"
              placeholder="Sin oferta"
              defaultValue={aPesos(producto?.salePriceCents ?? null)}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Codigo"
            htmlFor="sku"
            hint={
              producto
                ? "No se puede cambiar: es lo que evita duplicados al importar."
                : "Opcional. Si lo dejas vacio se genera uno con el nombre."
            }
          >
            <Input
              name="sku"
              placeholder="casa-1"
              defaultValue={producto?.sku ?? ""}
              /*
                El codigo es lo que hace que reimportar un archivo corrija en
                vez de duplicar. Cambiarlo en un producto que ya existe crearia
                uno nuevo en la siguiente carga y dejaria el viejo suelto.
              */
              readOnly={producto != null}
              disabled={producto != null}
            />
          </Field>

          <Field label="Categoria" htmlFor="category" hint="Para agrupar en la tienda.">
            <Input name="category" placeholder="Casas" defaultValue={producto?.category ?? ""} />
          </Field>
        </div>

        <Field
          label="Foto"
          htmlFor="image"
          hint={
            producto?.imageUrl
              ? "Ya tiene una. Si eliges otra, la reemplaza."
              : "Opcional, pero un producto sin foto se ve mucho menos en la tienda."
          }
        >
          <input
            id="image"
            name="image"
            type="file"
            accept="image/*"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Cantidad en inventario"
            htmlFor="stockQuantity"
            hint="Dejalo vacio si no llevas inventario. En 0 el producto sale como agotado."
            error={state.fieldErrors?.stockQuantity}
          >
            <Input
              name="stockQuantity"
              type="number"
              inputMode="numeric"
              min={0}
              step={1}
              placeholder="Sin control"
              defaultValue={producto?.stockQuantity ?? ""}
            />
          </Field>
          {producto && (
            <input type="hidden" name="previousStockQuantity" value={producto.stockQuantity ?? ""} />
          )}

          <label className="flex cursor-pointer items-start gap-2.5 sm:pt-6">
            <input
              type="checkbox"
              name="available"
              defaultChecked={producto?.available ?? true}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              <span className="block text-sm">Disponible</span>
              <span className="block text-xs text-muted-foreground">
                Agotado se sigue viendo en tu panel, pero no en la tienda ni lo ofrece el
                agente.
              </span>
            </span>
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="ghost" onClick={onClose} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" disabled={guardando}>
            {guardando ? "Guardando..." : "Guardar"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
