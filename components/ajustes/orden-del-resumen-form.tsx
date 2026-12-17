"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { ArrowDown, ArrowUp, Check, GripVertical, ListOrdered } from "lucide-react";

import {
  saveDailySummarySourceOrderAction,
  type DailySummaryOrderState,
} from "@/lib/actions/resumen-diario";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import type { DailySummarySourceOrder } from "@/types";

const initial: DailySummaryOrderState = {};

/**
 * Lo que se lleva movido, encima de lo que trae la pagina.
 *
 * Lo movido manda, pero solo sobre las fuentes que siguen elegidas: si arriba
 * se guarda que una deja de usarse, aqui desaparece, y una recien elegida
 * entra al final, donde la pone el backend. Se calcula al pintar en vez de
 * copiarse a un estado: asi no hay dos listas que mantener de acuerdo.
 */
function reconciliar(movido: string[] | null, delServidor: string[]): string[] {
  if (movido === null) return delServidor;
  const siguen = movido.filter((clave) => delServidor.includes(clave));
  return [...siguen, ...delServidor.filter((clave) => !siguen.includes(clave))];
}

/**
 * En que orden usa el resumen diario la informacion elegida.
 *
 * Solo salen las fuentes elegidas -y guardadas- en "Informacion incluida": el
 * catalogo dice que fuentes existen, no cual va primero, y una fuente que no
 * esta elegida no tiene lugar. Se guardan siempre todas: el backend rechaza un
 * orden al que le falte o le sobre alguna.
 *
 * Se ordena arrastrando o con las flechas. El arrastre va con eventos de
 * puntero y no con el arrastrar y soltar del navegador, que en un celular no
 * funciona con el dedo: con el mouse se arrastra la fila entera y con el dedo
 * se arrastra desde el asa, para que el resto de la fila deje hacer scroll.
 * Las flechas son lo mismo para quien no puede arrastrar, con el teclado.
 *
 * Es un formulario aparte, como el de las fuentes: guardar el orden no toca ni
 * la hora, ni los destinatarios, ni que fuentes estan elegidas.
 */
export function OrdenDelResumenForm({
  businessId,
  orden,
}: {
  businessId: string;
  orden: DailySummarySourceOrder;
}) {
  const [state, formAction, pending] = useActionState(
    saveDailySummarySourceOrderAction.bind(null, businessId),
    initial,
  );
  const [movido, setMovido] = useState<string[] | null>(null);
  // La fuente que se arrastra y con que puntero: con dos dedos en la pantalla,
  // solo manda el que empezo.
  const [arrastre, setArrastre] = useState<{ clave: string; puntero: number } | null>(null);
  const [aviso, setAviso] = useState("");
  const id = useId();
  const filas = useRef(new Map<string, HTMLLIElement>());
  // El boton que tiene que quedarse con el foco despues de mover con las
  // flechas: al reordenar, React puede mover en el documento el elemento que
  // lo tenia, y el foco se perderia a mitad de la lista.
  const enfocar = useRef<string | null>(null);

  useEffect(() => {
    if (enfocar.current === null) return;
    document.getElementById(enfocar.current)?.focus();
    enfocar.current = null;
  });

  const nombres = new Map(orden.orderedSources.map((f) => [f.key, f.name]));
  const claves = reconciliar(
    movido,
    orden.orderedSources.map((f) => f.key),
  );
  const nombre = (clave: string) => nombres.get(clave) ?? clave;
  const boton = (clave: string, hacia: "subir" | "bajar") => `${id}-${clave}-${hacia}`;

  function mover(clave: string, hacia: number) {
    const desde = claves.indexOf(clave);
    if (desde < 0 || hacia < 0 || hacia >= claves.length || desde === hacia) return;
    const siguiente = claves.filter((c) => c !== clave);
    siguiente.splice(hacia, 0, clave);
    setMovido(siguiente);
    setAviso(`${nombre(clave)} queda en el lugar ${hacia + 1} de ${claves.length}.`);
  }

  // Mientras se arrastra, el puntero se sigue en toda la ventana y no sobre la
  // fila: al reordenar, la fila cambia de sitio bajo el dedo.
  useEffect(() => {
    if (!arrastre) return;
    const { clave, puntero } = arrastre;

    function alMover(e: PointerEvent) {
      if (e.pointerId !== puntero) return;
      // Su lugar es cuantas de las otras filas tienen la mitad por encima del
      // puntero. No depende del orden en que se recorran.
      let destino = 0;
      for (const otra of claves) {
        if (otra === clave) continue;
        const caja = filas.current.get(otra)?.getBoundingClientRect();
        if (caja && caja.top + caja.height / 2 < e.clientY) destino++;
      }
      mover(clave, destino);
    }
    function alSoltar(e: PointerEvent) {
      if (e.pointerId === puntero) setArrastre(null);
    }

    window.addEventListener("pointermove", alMover);
    window.addEventListener("pointerup", alSoltar);
    window.addEventListener("pointercancel", alSoltar);
    return () => {
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerup", alSoltar);
      window.removeEventListener("pointercancel", alSoltar);
    };
  });

  function conFlecha(clave: string, desde: number, paso: -1 | 1) {
    const hacia = desde + paso;
    mover(clave, hacia);
    // En el borde la flecha que se pulso se apaga; el foco pasa a la otra.
    const enElBorde = hacia === 0 || hacia === claves.length - 1;
    const sigue = paso === -1 ? "subir" : "bajar";
    const otra = paso === -1 ? "bajar" : "subir";
    enfocar.current = boton(clave, enElBorde ? otra : sigue);
  }

  // onSubmit y no action={...}, por lo mismo que en los formularios de arriba:
  // despues de un error, el orden tiene que seguir como se dejo.
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    startTransition(() => formAction(datos));
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      <h3 id={`${id}-titulo`} className="text-sm font-medium">
        Prioridad de informacion
      </h3>

      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.savedAt && !state.error && <Alert variant="success">Guardado.</Alert>}

      <fieldset aria-labelledby={`${id}-titulo`} className="space-y-2">
        <p className="text-xs text-muted-foreground">
          En que orden usa el asistente la informacion elegida: la primera es la mas importante.
          Arrastrala o muevela con las flechas.
        </p>

        {claves.length === 0 ? (
          <EmptyState
            icon={ListOrdered}
            title="Sin informacion para ordenar"
            description="Selecciona primero las fuentes que haran parte del resumen diario."
          />
        ) : (
          <div className="space-y-2 pt-1">
            <p id={`${id}-orden`} className="text-xs font-medium">
              Orden del resumen
            </p>
            <ol
              aria-labelledby={`${id}-orden`}
              className="divide-y divide-border rounded-2xl border border-border"
            >
              {claves.map((clave, i) => (
                <li
                  key={clave}
                  ref={(fila) => {
                    if (fila) filas.current.set(clave, fila);
                    else filas.current.delete(clave);
                  }}
                  onPointerDown={(e) => {
                    if (arrastre || e.button !== 0) return;
                    const objetivo = e.target as HTMLElement;
                    if (objetivo.closest("button")) return;
                    // Con el dedo, solo desde el asa: el resto de la fila deja
                    // hacer scroll a la pagina.
                    if (e.pointerType !== "mouse" && !objetivo.closest("[data-asa]")) return;
                    e.preventDefault();
                    setArrastre({ clave, puntero: e.pointerId });
                  }}
                  className={cn(
                    "flex select-none items-center gap-3 px-4 py-2 transition-colors duration-150 first:rounded-t-2xl last:rounded-b-2xl",
                    arrastre === null && "cursor-grab",
                    arrastre?.clave === clave && "relative z-10 cursor-grabbing bg-accent shadow-sm",
                  )}
                >
                  <input type="hidden" name="orderedSources" value={clave} />
                  <span
                    data-asa
                    title="Arrastra para cambiar el orden"
                    className="-ml-2 flex size-9 shrink-0 touch-none items-center justify-center text-muted-foreground [-webkit-touch-callout:none]"
                  >
                    <GripVertical className="size-4" aria-hidden />
                  </span>
                  <span className="w-4 shrink-0 text-xs tabular-nums text-muted-foreground">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-medium">{nombre(clave)}</span>
                  <Button
                    id={boton(clave, "subir")}
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Subir ${nombre(clave)}`}
                    disabled={i === 0}
                    onClick={() => conFlecha(clave, i, -1)}
                  >
                    <ArrowUp aria-hidden />
                  </Button>
                  <Button
                    id={boton(clave, "bajar")}
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Bajar ${nombre(clave)}`}
                    disabled={i === claves.length - 1}
                    onClick={() => conFlecha(clave, i, 1)}
                  >
                    <ArrowDown aria-hidden />
                  </Button>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Lo que se movio, para quien no ve la lista. */}
        <p aria-live="polite" className="sr-only">
          {aviso}
        </p>
      </fieldset>

      {claves.length > 0 && (
        <Button type="submit" loading={pending}>
          {!pending && <Check aria-hidden />}
          Guardar prioridad
        </Button>
      )}
    </form>
  );
}
