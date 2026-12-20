"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MoreHorizontal } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * `triggerClassName` y `disabled` son opcionales y no cambian nada para quien
 * ya usaba este menu: sin ellos, el disparador sigue siendo el boton cuadrado
 * de icono de siempre. Estan para que un menu con etiqueta -"Descargar"- no
 * tenga que ser un segundo componente igual que este con otro borde.
 */
export function DropdownMenu({
  trigger,
  items,
  align = "end",
  className,
  triggerClassName,
  disabled = false,
  "aria-label": ariaLabel,
}: {
  trigger?: React.ReactNode;
  items: {
    label: string;
    /** Ruta de un logo que acompaña al nombre, como el del canal. */
    logo?: string;
    onClick?: () => void;
    destructive?: boolean;
    href?: string;
  }[];
  align?: "start" | "end";
  className?: string;
  triggerClassName?: string;
  disabled?: boolean;
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  // El menu va `fixed` y se coloca junto al boton: dentro de una tabla con
  // overflow (Tienda > Productos), un menu `absolute` quedaba recortado en las
  // ultimas filas. Abre hacia abajo si cabe y si no hacia arriba, sin salirse
  // de la pantalla; sigue al boton si se desplaza la pagina.
  useLayoutEffect(() => {
    if (!open) return;
    const colocar = () => {
      const boton = triggerRef.current;
      const menu = menuRef.current;
      if (!boton || !menu) return;
      const r = boton.getBoundingClientRect();
      const { clientWidth: anchoVista, clientHeight: altoVista } = document.documentElement;
      const margen = 8;
      const separacion = 4;
      const alto = menu.offsetHeight;
      const ancho = menu.offsetWidth;

      let top = r.bottom + separacion;
      if (top + alto > altoVista - margen) {
        const arriba = r.top - separacion - alto;
        top = arriba >= margen ? arriba : Math.max(margen, altoVista - margen - alto);
      }
      const left = Math.max(
        margen,
        Math.min(align === "end" ? r.right - ancho : r.left, anchoVista - margen - ancho),
      );
      menu.style.top = `${top}px`;
      menu.style.left = `${left}px`;
    };
    colocar();
    window.addEventListener("resize", colocar);
    window.addEventListener("scroll", colocar, true);
    return () => {
      window.removeEventListener("resize", colocar);
      window.removeEventListener("scroll", colocar, true);
    };
  }, [open, align]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        className={
          triggerClassName ??
          "inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        }
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
      >
        {trigger ?? <MoreHorizontal className="size-4" aria-hidden />}
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          className="fixed z-50 min-w-40 rounded-xl border border-border bg-background py-1 shadow-md"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              className={cn(
                "flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-accent",
                item.destructive && "text-destructive",
              )}
              onClick={() => {
                item.onClick?.();
                setOpen(false);
              }}
            >
              {item.logo && (
                // eslint-disable-next-line @next/next/no-img-element -- logo estático local
                <img src={item.logo} alt="" className="size-4 shrink-0 object-contain" />
              )}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
