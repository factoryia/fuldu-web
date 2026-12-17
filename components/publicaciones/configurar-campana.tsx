"use client";

import { useState } from "react";
import { ChevronRight, KeyRound } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { KeywordDeCampana } from "./keyword-de-campana";
import { ProductoDeLaPublicacion } from "./producto-de-la-publicacion";
import type { PostKeyword, Product } from "@/types";

/**
 * Lo que es propio de ESTA publicacion: la palabra clave de su campana y de
 * que producto habla.
 *
 * En un modal y no en la pagina. Son dos cosas que se tocan una vez, al
 * publicar, y tenerlas siempre a la vista empujaba los comentarios -que es a
 * lo que se entra aqui- hasta la mitad de la pantalla.
 */
export function ConfigurarCampana({
  businessId,
  postRef,
  keyword,
  productos,
  /** Si la palabra clave aplica: solo Instagram la usa en el enlace. */
  conPalabraClave,
}: {
  businessId: string;
  postRef: string;
  keyword: PostKeyword | null;
  productos: Product[];
  conPalabraClave: boolean;
}) {
  const [abierto, setAbierto] = useState(false);

  const producto = productos.find((p) => p.id === keyword?.productId);
  const resumen = [
    conPalabraClave ? (keyword?.keyword ?? "Sin palabra clave") : null,
    producto ? producto.title : "Producto automatico",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:border-primary/40"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <KeyRound className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Esta publicacion</span>
          <span className="block truncate text-xs text-muted-foreground">{resumen}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
          Editar
          <ChevronRight className="size-3.5" aria-hidden />
        </span>
      </button>

      {abierto && (
        <Dialog
          title="Esta publicacion"
          description="Dos cosas que solo valen aqui, y que la respuesta automatica usa cuando conteste."
          onClose={() => setAbierto(false)}
        >
          <div className="space-y-6">
            {conPalabraClave && keyword && (
              <KeywordDeCampana
                businessId={businessId}
                postRef={postRef}
                keyword={keyword}
                plano
              />
            )}
            <ProductoDeLaPublicacion
              businessId={businessId}
              postRef={postRef}
              productos={productos}
              actual={keyword?.productId ?? null}
              plano
            />
          </div>
        </Dialog>
      )}
    </>
  );
}
