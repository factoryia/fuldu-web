"use client";

import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";

import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { AdminButton } from "@/components/admin/admin-button";
import { CatalogoDeMetaForm } from "@/components/ajustes/catalogo-de-meta-form";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function VenderAdmin({
  enlace,
  feedMeta,
  businessId,
  catalogId = null,
}: {
  enlace: string | null;
  feedMeta?: string | null;
  /** Con el negocio, sale el campo para pegar el ID del catalogo de Meta. */
  businessId?: string;
  catalogId?: string | null;
}) {
  const [copiado, setCopiado] = useState(false);
  const [feedCopiado, setFeedCopiado] = useState(false);

  async function copiar() {
    if (!enlace) return;
    await navigator.clipboard.writeText(enlace);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  async function copiarFeed() {
    if (!feedMeta) return;
    await navigator.clipboard.writeText(feedMeta);
    setFeedCopiado(true);
    setTimeout(() => setFeedCopiado(false), 2000);
  }

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Vender por enlace"
        description="Enlace real de tu tienda publica."
      />

      <div className="mt-8 max-w-lg space-y-6">
        {enlace ? (
          <>
            <Field label="Enlace de tienda" htmlFor="store-link">
              <Input id="store-link" readOnly defaultValue={enlace} className="admin-control h-10" />
            </Field>
            <div className="flex gap-2">
              <AdminButton variant="secondary" type="button" onClick={copiar}>
                {copiado ? (
                  <Check className="size-4" aria-hidden />
                ) : (
                  <Copy className="size-4" aria-hidden />
                )}
                {copiado ? "Copiado" : "Copiar enlace"}
              </AdminButton>
              <a href={enlace} target="_blank" rel="noreferrer">
                <AdminButton variant="secondary" type="button">
                  <Link2 className="size-4" aria-hidden />
                  Abrir tienda
                </AdminButton>
              </a>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Tu negocio aun no tiene slug publico. Configuralo en Ajustes → Perfil.
          </p>
        )}

        {feedMeta && (
          <div className="border-t border-border pt-6">
            <Field label="Feed para catalogo de Meta" htmlFor="feed-meta">
              <Input id="feed-meta" readOnly defaultValue={feedMeta} className="admin-control h-10" />
            </Field>
            <div className="mt-2 flex gap-2">
              <AdminButton variant="secondary" type="button" onClick={copiarFeed}>
                {feedCopiado ? (
                  <Check className="size-4" aria-hidden />
                ) : (
                  <Copy className="size-4" aria-hidden />
                )}
                {feedCopiado ? "Copiado" : "Copiar enlace"}
              </AdminButton>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Pégalo en Meta Commerce Manager como origen de datos (feed por URL) al crear el
              catálogo de WhatsApp/Instagram Shopping.
            </p>
          </div>
        )}

        {/* Paso 2: con el catalogo creado en Meta, su ID va aqui y el agente
            manda los productos como productos del catalogo de WhatsApp. */}
        {businessId && <CatalogoDeMetaForm businessId={businessId} catalogId={catalogId} />}
      </div>
    </AdminScroll>
  );
}
