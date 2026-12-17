"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Un paso del tour.
 *
 * @param ancla selector CSS de lo que se resalta. Si no aparece en la
 *              pantalla, el paso se salta solo: es lo que permite un tour que
 *              habla de PQRS en un negocio que no tiene PQRS sin escribir dos
 *              tours distintos.
 */
export interface PasoDelTour {
  ancla?: string;
  titulo: string;
  texto: string;
}

/** Margen entre el recuadro resaltado y el globo, para que no se toquen. */
const AIRE = 12;

/**
 * Un tour guiado sobre la pantalla real.
 *
 * <h3>Por que sobre la pantalla y no un video</h3>
 *
 * Porque lo que hay que aprender no es la teoria, es DONDE esta cada cosa en
 * su propia cuenta. Un tour que resalta el boton de verdad y lo nombra deja al
 * dueno mirando su menu, no el de un video con datos de otro.
 *
 * <h3>Se salta solo lo que no existe</h3>
 *
 * Cada paso apunta a un selector. Si ese elemento no esta -porque el negocio
 * no compro ese modulo, o porque el asesor no tiene ese permiso- el paso
 * desaparece. Sin eso, el tour le ensenaria a la mitad de la gente funciones
 * que no puede usar, que es peor que no explicar nada.
 */
export function Tour({
  pasos,
  clave,
  onCerrar,
}: {
  pasos: PasoDelTour[];
  /** Con que nombre se recuerda que ya se vio. Uno por tour. */
  clave: string;
  onCerrar?: () => void;
}) {
  const [i, setI] = useState(0);

  /**
   * Que pasos existen en esta pantalla y donde esta el ancla del actual.
   *
   * Van juntos en un estado porque se calculan de lo mismo -el DOM ya
   * pintado- y separarlos hacia que un render los dejara descuadrados: la
   * caja de un paso con la lista del anterior.
   */
  const [medida, setMedida] = useState<{ visibles: PasoDelTour[]; caja: DOMRect | null }>({
    visibles: [],
    caja: null,
  });

  const { visibles, caja } = medida;
  const paso = visibles[i];

  const medir = useCallback(() => {
    const hay = pasos.filter((p) => !p.ancla || document.querySelector(p.ancla));
    const actual = hay[i];

    if (!actual?.ancla) {
      setMedida({ visibles: hay, caja: null });
      return;
    }
    const el = document.querySelector(actual.ancla);
    if (!el) {
      setMedida({ visibles: hay, caja: null });
      return;
    }
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    setMedida({ visibles: hay, caja: el.getBoundingClientRect() });
  }, [pasos, i]);

  useLayoutEffect(() => {
    // Medir el DOM ya pintado solo se puede hacer despues de pintarlo: es el
    // caso para el que existe useLayoutEffect, y por eso el setState de aqui
    // dentro es el patron correcto y no un descuido.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    medir();
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, true);
    return () => {
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir, true);
    };
  }, [medir]);

  const cerrar = useCallback(() => {
    try {
      localStorage.setItem(clave, "visto");
    } catch {
      // Modo incognito o almacenamiento bloqueado: el tour volvera a salir.
      // Es molesto, pero menos que romper la pantalla por guardar una marca.
    }
    onCerrar?.();
  }, [clave, onCerrar]);

  // Escape cierra: es un panel que tapa la pantalla, y quien quiere salir de
  // algo asi lo primero que pulsa es Escape.
  useEffect(() => {
    function alTeclado(e: KeyboardEvent) {
      if (e.key === "Escape") cerrar();
    }
    window.addEventListener("keydown", alTeclado);
    return () => window.removeEventListener("keydown", alTeclado);
  }, [cerrar]);

  if (!paso) return null;

  const ultimo = i === visibles.length - 1;
  // +1: la bienvenida ya conto como paso 1.
  const numero = i + 2;
  const total = visibles.length + 1;

  // El globo va debajo del ancla, salvo que no quepa: entonces encima.
  const arriba = caja ? caja.bottom + AIRE : 0;
  const cabeDebajo = caja ? caja.bottom + 220 < window.innerHeight : true;

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Guia">
      {/* El velo oscurece todo menos el ancla. Un recorte con box-shadow
          gigante es lo unico que ilumina un elemento sin sacarlo de su sitio:
          moverlo a una capa de encima rompe su posicion y sus estilos. */}
      <div
        className="absolute inset-0 bg-black/60 transition-all"
        style={
          caja
            ? {
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                clipPath: `polygon(
                  0% 0%, 0% 100%, ${caja.left - 6}px 100%, ${caja.left - 6}px ${caja.top - 6}px,
                  ${caja.right + 6}px ${caja.top - 6}px, ${caja.right + 6}px ${caja.bottom + 6}px,
                  ${caja.left - 6}px ${caja.bottom + 6}px, ${caja.left - 6}px 100%, 100% 100%, 100% 0%
                )`,
              }
            : undefined
        }
        onClick={cerrar}
      />

      {caja && (
        <div
          className="pointer-events-none absolute rounded-lg ring-2 ring-primary"
          style={{
            top: caja.top - 6,
            left: caja.left - 6,
            width: caja.width + 12,
            height: caja.height + 12,
          }}
        />
      )}

      <div
        className="absolute w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card p-5 shadow-xl"
        style={
          caja
            ? {
                top: cabeDebajo ? arriba : undefined,
                bottom: cabeDebajo ? undefined : window.innerHeight - caja.top + AIRE,
                left: Math.min(Math.max(12, caja.left), window.innerWidth - 352),
              }
            : { top: "50%", left: "50%", transform: "translate(-50%, -50%)" }
        }
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-[15px] font-semibold tracking-[-0.01em]">{paso.titulo}</p>
          <button
            type="button"
            onClick={cerrar}
            aria-label="Cerrar la guia"
            className="-mr-1 -mt-1 rounded-lg p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{paso.texto}</p>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-[13px] tabular-nums text-muted-foreground">
            {numero}/{total}
          </span>

          <div className="flex gap-2">
            {i > 0 && (
              <Button type="button" variant="outline" size="sm" onClick={() => setI(i - 1)}>
                Atrás
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => (ultimo ? cerrar() : setI(i + 1))}
            >
              {ultimo ? "Listo" : "Siguiente"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Si a este usuario ya se le mostro ese tour. */
export function tourVisto(clave: string): boolean {
  try {
    return localStorage.getItem(clave) === "visto";
  } catch {
    return false;
  }
}
