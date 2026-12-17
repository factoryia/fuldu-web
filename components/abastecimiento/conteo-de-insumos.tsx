"use client";

import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";

import { cantidad } from "@/lib/inventario";
import {
  avanceDelConteo,
  conConteo,
  pasoDelConteo,
  yaContado,
  type Edicion,
  type Ediciones,
} from "@/lib/pedido-de-abastecimiento";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { InsumoDelPedido } from "@/types";
import { CampoDeCantidad } from "./comunes";

const SIN_SECCION = "Otros";

/**
 * El conteo de los insumos que la sede cuenta a mano, pensado para hacerlo de
 * pie y con el celular (mockup 1, 12 nov 2026): uno por tarjeta, con − y +,
 * la unidad a la vista, cuanto falta y lo que resulta de cada conteo. Lo demas
 * del pedido no se toca aqui: ya lo calculo el sistema.
 */
export function ConteoDeInsumos({
  insumos,
  ediciones,
  secciones,
  editar,
  recuperados = 0,
  alSeguir,
  bloqueado,
}: {
  /** Solo los que se cuentan a mano. */
  insumos: InsumoDelPedido[];
  ediciones: Ediciones;
  /** La seccion del maestro de cada insumo, por su referencia; sin ella van juntos. */
  secciones: Record<string, string>;
  editar: (ref: string, parcial: Partial<Edicion>) => void;
  /** Cuantos conteos volvieron del borrador guardado en este equipo. */
  recuperados?: number;
  alSeguir: () => void;
  bloqueado: boolean;
}) {
  const [soloLoQueFalta, setSoloLoQueFalta] = useState(false);
  const avance = avanceDelConteo(insumos, ediciones);

  const grupos = useMemo(() => {
    const porSeccion = new Map<string, InsumoDelPedido[]>();
    for (const i of insumos) {
      const s = secciones[i.productRef] ?? SIN_SECCION;
      porSeccion.set(s, [...(porSeccion.get(s) ?? []), i]);
    }
    return [...porSeccion.entries()];
  }, [insumos, secciones]);
  const conSecciones = grupos.length > 1 || grupos[0]?.[0] !== SIN_SECCION;

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-medium">
            Contaste {avance.contados} de {avance.total}
          </span>
          <span className="text-muted-foreground">
            {avance.faltan === 0 ? "Conteo completo" : `Faltan ${avance.faltan}`}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Avance del conteo"
          aria-valuemin={0}
          aria-valuemax={avance.total}
          aria-valuenow={avance.contados}
          className="h-2 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-[var(--success)] transition-[width]"
            style={{
              width: `${avance.total ? (avance.contados / avance.total) * 100 : 0}%`,
            }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {recuperados > 0
            ? `Recuperamos ${recuperados === 1 ? "1 conteo" : `${recuperados} conteos`} de este equipo. `
            : ""}
          Lo que cuentas se guarda en este equipo por un día.
        </p>
      </div>

      {avance.faltan > 0 || soloLoQueFalta ? (
        <div className="flex justify-end">
          <button
            type="button"
            aria-pressed={soloLoQueFalta}
            onClick={() => setSoloLoQueFalta(!soloLoQueFalta)}
            className="text-sm font-medium text-destructive underline-offset-4 hover:underline"
          >
            {soloLoQueFalta ? "Ver todos" : "Ver solo lo que falta"}
          </button>
        </div>
      ) : null}

      {grupos.map(([seccion, delGrupo], n) => {
        const visibles = soloLoQueFalta
          ? delGrupo.filter((i) => !yaContado(ediciones[i.productRef]))
          : delGrupo;
        if (visibles.length === 0) return null;
        return (
          <section key={seccion} className="space-y-3">
            {conSecciones && (
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {seccion} · {n + 1} de {grupos.length}
              </h3>
            )}
            <ul className="space-y-3">
              {visibles.map((i) => (
                <Tarjeta
                  key={i.productRef}
                  original={i}
                  edicion={ediciones[i.productRef]}
                  editar={(p) => editar(i.productRef, p)}
                  bloqueado={bloqueado}
                />
              ))}
            </ul>
          </section>
        );
      })}

      {soloLoQueFalta && avance.faltan === 0 && (
        <p className="rounded-xl border border-border bg-card px-4 py-8 text-center text-sm text-muted-foreground">
          No falta nada por contar.
        </p>
      )}

      <div className="sticky bottom-0 -mx-1 space-y-2 border-t border-border bg-background/95 px-1 py-3 backdrop-blur">
        <p className="text-center text-xs text-muted-foreground">
          Lo demás ya lo calculó el sistema con las ventas del POS.
        </p>
        <Button size="lg" className="w-full" onClick={alSeguir}>
          Siguiente: revisar pedido
        </Button>
      </div>
    </div>
  );
}

function Tarjeta({
  original,
  edicion,
  editar,
  bloqueado,
}: {
  original: InsumoDelPedido;
  edicion: Edicion | undefined;
  editar: (parcial: Partial<Edicion>) => void;
  bloqueado: boolean;
}) {
  const contado = yaContado(edicion);
  const i = conConteo(original, edicion);
  const unidad = (original.unidad ?? "unidad").toLowerCase();
  const mover = (delta: number) =>
    editar({ contado: pasoDelConteo(edicion?.contado, delta) });

  return (
    <li className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">{original.nombre}</p>
          <p className="text-sm text-muted-foreground">Se cuenta por {unidad}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="size-11"
            aria-label={`Quitar uno de ${original.nombre}`}
            disabled={bloqueado}
            onClick={() => mover(-1)}
          >
            <Minus aria-hidden />
          </Button>
          <CampoDeCantidad
            aria-label={`Tienes de ${original.nombre}`}
            placeholder="?"
            className="h-11 w-16 text-center text-base"
            value={edicion?.contado ?? ""}
            disabled={bloqueado}
            onCambio={(v) => editar({ contado: v })}
          />
          <Button
            variant="outline"
            size="icon"
            className="size-11"
            aria-label={`Agregar uno de ${original.nombre}`}
            disabled={bloqueado}
            onClick={() => mover(1)}
          >
            <Plus aria-hidden />
          </Button>
        </div>
      </div>
      {/* Sin contar, la tarjeta no repite la instruccion: en el celular son 119 tarjetas. */}
      {contado && (
        <p
          className={cn(
            "rounded-lg px-3 py-2 text-sm",
            i.sugerido > 0
              ? "bg-sky-500/10 text-sky-800 dark:text-sky-200"
              : "bg-[var(--success)]/10 text-[var(--success)]",
          )}
        >
          {i.sugerido > 0
            ? `Tienes ${cantidad(i.existencia, i.unidad)}. Se piden ${cantidad(i.sugerido, i.unidad)} para completar ${cantidad(i.existencia + i.sugerido, i.unidad)}.`
            : "Alcanza. No hace falta pedir."}
        </p>
      )}
    </li>
  );
}
