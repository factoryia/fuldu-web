"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { ACCIONES, FILTRO_LABEL } from "@/lib/superadmins";
import { cn } from "@/lib/utils";
import type { SuperAdminAction } from "@/types";

/**
 * Que clase de movimiento ensenar en el historial.
 *
 * En la URL, como los filtros del registro de cada negocio: se comparte por
 * enlace, sobrevive a recargar, y cambiarlo vuelve a la primera pagina -quedarse
 * en la 7 de un resultado que ahora tiene una es la forma mas rapida de que
 * parezca que no hay nada-.
 *
 * No es un adorno. Los accesos negados los puede provocar cualquiera con una
 * cuenta, y sin filtro bastaria con provocar muchos para que un alta o una
 * desactivacion de verdad quedaran paginas mas abajo.
 */
export function FiltroDelHistorial({
  accion,
  basePath,
}: {
  accion: SuperAdminAction | null;
  basePath: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pendiente, empezar] = useTransition();

  function elegir(valor: string) {
    const siguiente = new URLSearchParams(params.toString());
    if (valor) siguiente.set("action", valor);
    else siguiente.delete("action");
    siguiente.delete("page");
    const query = siguiente.toString();
    empezar(() => router.push(query ? `${basePath}?${query}` : basePath, { scroll: false }));
  }

  return (
    <label
      className={cn(
        "flex shrink-0 items-center gap-2 text-[13px] text-muted-foreground",
        pendiente && "opacity-60",
      )}
    >
      Mostrar
      {/* Con nombre propio: dentro de su etiqueta, el navegador lo nombraba
          por la opcion elegida ("Todo"), que no dice para que sirve. */}
      <select
        aria-label="Mostrar en el historial"
        value={accion ?? ""}
        onChange={(e) => elegir(e.target.value)}
        className="h-9 rounded-lg border border-border bg-background px-2.5 text-[13px] text-foreground outline-none transition-colors focus-visible:border-ring"
      >
        <option value="">Todo</option>
        {ACCIONES.map((a) => (
          <option key={a} value={a}>
            {FILTRO_LABEL[a]}
          </option>
        ))}
      </select>
    </label>
  );
}
