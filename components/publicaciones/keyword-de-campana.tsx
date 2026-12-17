"use client";

import { useActionState } from "react";
import { KeyRound } from "lucide-react";

import { guardarKeywordAction, type KeywordState } from "@/lib/actions/comentarios";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PostKeyword } from "@/types";

const inicial: KeywordState = {};

/**
 * La palabra clave de campana de esta publicacion.
 *
 * Es lo que va en el enlace a WhatsApp del mensaje directo automatico:
 * wa.me/57...?text=PATRIMONIO. Se pone aqui, al lado de la publicacion, y no
 * en una lista aparte: el dueno reconoce la publicacion por la foto, no por
 * el id de Meta. Sin palabra clave, el enlace lleva INFO; nunca se adivina la
 * campana por el titulo.
 */
export function KeywordDeCampana({
  businessId,
  postRef,
  keyword,
  plano = false,
}: {
  businessId: string;
  postRef: string;
  keyword: PostKeyword;
  /** Dentro de otra tarjeta: sin marco propio, que serian dos cajas. */
  plano?: boolean;
}) {
  const [state, guardar, guardando] = useActionState(
    guardarKeywordAction.bind(null, businessId, postRef),
    inicial,
  );
  const efectiva = state.efectiva ?? keyword.efectiva;

  return (
    <form action={guardar} className={plano ? "" : "rounded-xl border border-border bg-card p-4"}>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-1">
          <span className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <KeyRound className="size-3.5" aria-hidden />
            Palabra clave de campana
          </span>
          <Input
            name="keyword"
            placeholder="PATRIMONIO"
            defaultValue={state.keyword ?? keyword.keyword ?? ""}
            maxLength={40}
          />
        </label>
        <Button type="submit" variant="secondary" disabled={guardando}>
          {guardando ? "Guardando..." : "Guardar"}
        </Button>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        Va en el enlace del mensaje directo automatico:{" "}
        <code className="rounded bg-muted px-1 py-0.5">?text={efectiva}</code>. Vacia, el enlace
        lleva INFO.
      </p>

      {state.error && (
        <div className="mt-2">
          <Alert variant="error">{state.error}</Alert>
        </div>
      )}
      {state.savedAt && !state.error && (
        <div className="mt-2">
          <Alert variant="success">Guardada. Aplica a los comentarios que entren desde ahora.</Alert>
        </div>
      )}
    </form>
  );
}
