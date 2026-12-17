"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Menos de esto no cuenta: los anchos con decimales dejan restos de un pixel. */
const HOLGURA = 1;

/** Cuanto avanza cada pulsacion: casi una pantalla, dejando ver algo de lo anterior. */
const PASO = 0.8;

function sinMovimiento() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

/**
 * Una fila que se recorre en horizontal, con flechas cuando no cabe.
 *
 * Es solo presentacion: lo que va dentro no se entera de que existe. El scroll
 * nativo sigue funcionando igual -con el dedo, el trackpad o el tabulador-, y
 * las flechas son para quien no tiene ninguna de esas tres cosas a mano: con
 * un raton sin rueda horizontal, una etiqueta cortada era inalcanzable.
 *
 * <h3>Cuando se ven las flechas</h3>
 *
 * Solo si el contenido no cabe. Aparecen las dos a la vez y se deshabilitan
 * en cada extremo, en vez de aparecer y desaparecer por separado: si una se
 * fuera al llegar al principio, la fila cambiaria de ancho y el contenido
 * saltaria justo debajo del cursor.
 *
 * Se recalcula al hacer scroll, al cambiar el ancho de la fila (ventana,
 * panel lateral) y al cambiar el ancho del contenido (se anade o se quita
 * algo). Los dos ultimos los vigila un ResizeObserver, asi que no hace falta
 * que quien lo usa avise de nada.
 *
 * @param activo una clave que cambia cuando cambia lo seleccionado. Al
 *               cambiar, el elemento con `aria-current="true"` se trae a la
 *               vista si quedo cortado: elegir un filtro desde un enlace o
 *               volver con el boton de atras no puede dejarlo fuera.
 */
export function ScrollRow({
  children,
  label,
  activo,
  className,
}: {
  children: React.ReactNode;
  /** Que se recorre, para las flechas: "Filtros de la bandeja". */
  label: string;
  activo?: string;
  className?: string;
}) {
  const fila = useRef<HTMLDivElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState({ desborda: false, izquierda: false, derecha: false });

  const medir = useCallback(() => {
    const el = fila.current;
    if (!el) return;
    const desborda = el.scrollWidth > el.clientWidth + HOLGURA;
    const izquierda = desborda && el.scrollLeft > HOLGURA;
    const derecha = desborda && el.scrollLeft + el.clientWidth < el.scrollWidth - HOLGURA;
    setEstado((prev) =>
      prev.desborda === desborda && prev.izquierda === izquierda && prev.derecha === derecha
        ? prev
        : { desborda, izquierda, derecha },
    );
  }, []);

  useLayoutEffect(() => {
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(() => medir());
    if (fila.current) observador.observe(fila.current);
    if (contenido.current) observador.observe(contenido.current);
    return () => observador.disconnect();
  }, [medir]);

  // La primera vez se coloca de golpe; despues, con transicion.
  const primera = useRef(true);
  useEffect(() => {
    const el = fila.current;
    const marcado = el?.querySelector<HTMLElement>('[aria-current="true"]');
    const suave = !primera.current && !sinMovimiento();
    primera.current = false;
    if (!el || !marcado) return;

    // A mano y no con scrollIntoView: ese tambien mueve los contenedores de
    // arriba en vertical, y la lista de chats saltaria.
    const caja = el.getBoundingClientRect();
    const suyo = marcado.getBoundingClientRect();
    let delta = 0;
    if (suyo.left < caja.left) delta = suyo.left - caja.left;
    else if (suyo.right > caja.right) delta = suyo.right - caja.right;
    if (delta !== 0) desplazar(el, delta, suave);
  }, [activo]);

  function mover(sentido: -1 | 1) {
    const el = fila.current;
    if (!el) return;
    desplazar(el, sentido * el.clientWidth * PASO, !sinMovimiento());
  }

  return (
    <div className={cn("flex min-w-0 items-center gap-1", className)}>
      {estado.desborda && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 rounded-lg"
          aria-label={`${label}: ver anteriores`}
          disabled={!estado.izquierda}
          onClick={() => mover(-1)}
        >
          <ChevronLeft aria-hidden />
        </Button>
      )}

      <div
        ref={fila}
        data-scroll-row=""
        onScroll={medir}
        className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain scrollbar-none"
      >
        <div ref={contenido} className="flex w-max items-center gap-1.5">
          {children}
        </div>
      </div>

      {estado.desborda && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 rounded-lg"
          aria-label={`${label}: ver siguientes`}
          disabled={!estado.derecha}
          onClick={() => mover(1)}
        >
          <ChevronRight aria-hidden />
        </Button>
      )}
    </div>
  );
}

/** scrollBy donde existe; si no, a mano (lo que no tenga suavizado salta, y ya). */
function desplazar(el: HTMLElement, delta: number, suave: boolean) {
  if (typeof el.scrollBy === "function") {
    el.scrollBy({ left: delta, behavior: suave ? "smooth" : "auto" });
  } else {
    el.scrollLeft += delta;
  }
}
