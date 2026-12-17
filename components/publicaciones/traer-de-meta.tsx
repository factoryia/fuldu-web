"use client";

import { useActionState, useEffect, useRef } from "react";
import { RefreshCw } from "lucide-react";

import {
  importarComentariosAction,
  type ImportacionState,
} from "@/lib/actions/comentarios";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";

const inicial: ImportacionState = {};

/**
 * Baja de Meta los comentarios de las publicaciones que ya se ven.
 *
 * Las fotos salen solas al abrir la pagina. Este boton rellena los hilos
 * para no tener que abrir cada una, y se puede repetir cuando el dueno quiera.
 */
export function TraerDeMeta({
  businessId,
  compact = false,
}: {
  businessId: string;
  compact?: boolean;
}) {
  const [state, traer, trayendo] = useActionState(
    importarComentariosAction.bind(null, businessId),
    inicial,
  );

  const r = state.resultado;
  const visto = useRef("");

  useEffect(() => {
    const clave = state.error
      ? `e:${state.error}`
      : r
        ? `r:${r.publicaciones}:${r.comentarios}:${r.errores.join("|")}`
        : "";
    if (!clave || clave === visto.current) return;
    visto.current = clave;
    if (state.error) {
      toast.error(state.error);
      return;
    }
    if (!r) return;
    const texto =
      r.publicaciones === 0
        ? "Meta no devolvio ninguna publicacion de las cuentas conectadas."
        : `${r.publicaciones} ${r.publicaciones === 1 ? "publicacion revisada" : "publicaciones revisadas"} · ${r.comentarios} ${r.comentarios === 1 ? "comentario nuevo" : "comentarios nuevos"}`;
    if (r.errores.length > 0) toast.info(`${texto}. ${r.errores.join(" · ")}`);
    else toast.success(texto);
  }, [state.error, r]);

  return (
    <form action={traer}>
      <Button type="submit" variant="secondary" size={compact ? "sm" : "md"} disabled={trayendo}>
        <RefreshCw className={`size-4 ${trayendo ? "animate-spin" : ""}`} aria-hidden />
        {trayendo ? "Sincronizando..." : compact ? "Sincronizar" : "Sincronizar comentarios"}
      </Button>
    </form>
  );
}
