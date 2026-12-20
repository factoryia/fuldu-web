"use client";

import { useActionState } from "react";

import { guardarCatalogoDeMetaAction, type CatalogoDeMetaState } from "@/lib/actions/tienda-conectada";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/**
 * El catalogo de Meta del negocio con catalogo propio en mezzi (The Body Shop,
 * 23 oct 2026). Con el, el agente manda los productos por WhatsApp como
 * productos del catalogo: el cliente los ve con "Ver" y "Anadir al carrito" y
 * manda el carrito sin salir del chat.
 */
export function CatalogoDeMetaForm({ businessId, catalogId }: { businessId: string; catalogId: string | null }) {
  const [estado, guardar, guardando] = useActionState<CatalogoDeMetaState, FormData>(
    guardarCatalogoDeMetaAction.bind(null, businessId),
    { catalogId },
  );
  const actual = estado.catalogId ?? null;

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <h2 className="text-sm font-medium">Catálogo de Meta para WhatsApp</h2>
      <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
        Si tu catálogo de Meta Commerce Manager se cargó con la hoja de productos de fuldu y está conectado a tu
        número de WhatsApp, pega aquí su ID. El agente mandará los productos como productos del catálogo de
        WhatsApp, con «Ver» y «Añadir al carrito». Sin ID, los manda como foto con su ficha.
      </p>
      <form action={guardar} className="mt-4 flex flex-wrap items-end gap-2">
        <div className="min-w-[240px] flex-1">
          <Field label="ID del catálogo" htmlFor="catalogo-de-meta">
            <Input
              id="catalogo-de-meta"
              name="catalogId"
              inputMode="numeric"
              placeholder="Pega aquí el ID (solo números)"
              defaultValue={catalogId ?? ""}
            />
          </Field>
        </div>
        <Button type="submit" variant="secondary" disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar"}
        </Button>
      </form>
      {estado.error && (
        <div className="mt-2">
          <Alert variant="error">{estado.error}</Alert>
        </div>
      )}
      {!estado.guardadoAt && (
        <p className="mt-2 text-xs text-muted-foreground">
          {catalogId ? `Guardado: el agente usa el catálogo ${catalogId}.` : "Sin ID guardado: el agente manda fichas con foto."}
        </p>
      )}
      {estado.guardadoAt && !estado.error && (
        <p className="mt-2 text-xs text-muted-foreground">
          {actual ? `Guardado: el agente usa el catálogo ${actual}.` : "Quitado: el agente manda fichas con foto."}
        </p>
      )}
    </section>
  );
}
