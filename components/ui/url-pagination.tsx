"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * "Mostrando 1-25 de 4.821", con la pagina en la URL.
 *
 * <b>No es {@link Pagination}</b>, la de la tienda, y por eso son dos. Aquella
 * avisa por callback y el estado vive en el navegador: sirve para una tabla que
 * ya tiene todas sus filas cargadas. Esta pone la pagina en la URL y deja que
 * el servidor traiga solo esas filas, que es lo que hace falta cuando la lista
 * no cabe en una respuesta. Ademas asi la pagina se puede compartir, sobrevive
 * a un refresco y el boton de atras hace lo que se espera.
 *
 * Tampoco es el patron de la bandeja, que carga mas al bajar: aquella es una
 * lista viva y esta no, y aqui hace falta saber cuantas paginas hay.
 *
 * <b>Los demas parametros se conservan.</b> Cambiar de pagina no puede borrar
 * la busqueda escrita ni el filtro elegido: se copian los que ya estaban y solo
 * se toca {@code page}. La primera pagina lo quita en vez de escribir
 * {@code page=0}, para que la URL de partida sea la limpia.
 */
export function UrlPagination({
  page,
  size,
  total,
  basePath,
}: {
  /** Desde cero, como lo devuelve el backend. */
  page: number;
  size: number;
  total: number;
  /** A donde apuntan los pasos. Sin el, se reescribiria la ruta actual. */
  basePath: string;
}) {
  const router = useRouter();
  const params = useSearchParams();

  const paginas = Math.max(1, Math.ceil(total / size));
  const desde = total === 0 ? 0 : page * size + 1;
  const hasta = Math.min((page + 1) * size, total);

  function ir(destino: number) {
    const siguiente = new URLSearchParams(params.toString());
    if (destino === 0) siguiente.delete("page");
    else siguiente.set("page", String(destino));
    router.push(`${basePath}?${siguiente}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
      <p className="text-[12px] text-subtle">
        Mostrando {desde.toLocaleString("es-CO")}-{hasta.toLocaleString("es-CO")} de{" "}
        {total.toLocaleString("es-CO")}
      </p>

      {paginas > 1 && (
        <div className="flex items-center gap-1">
          <Paso
            etiqueta="Anterior"
            icono={ChevronLeft}
            disabled={page === 0}
            onClick={() => ir(page - 1)}
          />
          <span className="px-2 text-[12px] text-muted-foreground">
            Pagina {(page + 1).toLocaleString("es-CO")} de {paginas.toLocaleString("es-CO")}
          </span>
          <Paso
            etiqueta="Siguiente"
            icono={ChevronRight}
            disabled={page + 1 >= paginas}
            onClick={() => ir(page + 1)}
          />
        </div>
      )}
    </div>
  );
}

function Paso({
  etiqueta,
  icono: Icono,
  disabled,
  onClick,
}: {
  etiqueta: string;
  icono: typeof ChevronLeft;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={etiqueta}
      className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
    >
      <Icono className="size-3.5" aria-hidden />
      {/* El texto se esconde en movil: dos botones con palabra empujan el
          contador de paginas a otra linea. La flecha y el aria-label bastan. */}
      <span className="hidden sm:inline">{etiqueta}</span>
    </button>
  );
}
