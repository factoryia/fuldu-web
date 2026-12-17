"use client";

import { useState } from "react";

import { cantidad } from "@/lib/inventario";
import {
  RAZONES_PARA_PEDIR_MAS,
  RAZONES_PARA_PEDIR_MENOS,
  atencionDe,
  cantidadPedida,
  conConteo,
  type Atencion,
  type Edicion,
  type Ediciones,
  enCompra,
  enSuUnidad,
  factorDeCompra,
  unidadEnQuePide,
} from "@/lib/pedido-de-abastecimiento";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import type { InsumoDelPedido } from "@/types";
import { CampoDeCantidad, Pastilla } from "./comunes";

const texto = (n: number) => String(Math.max(0, n)).replace(".", ",");

/**
 * Lo unico que la sede tiene que resolver antes de confirmar (mockup 2, 12 nov
 * 2026): lo que pide de mas o de menos, con su razon de un toque. Lo demas ya
 * esta listo y va plegado abajo.
 */
export function InsumosConAtencion({
  insumos,
  ediciones,
  pendientes,
  editar,
  alSalir,
  bloqueado,
}: {
  insumos: InsumoDelPedido[];
  ediciones: Ediciones;
  /** Cuantos faltan por resolver (para el titulo). */
  pendientes: number;
  /** mover=true: el cambio ya se decidio (un boton), el insumo se reubica de una vez. */
  editar: (ref: string, parcial: Partial<Edicion>, mover?: boolean) => void;
  /** Al salir de un campo: ahi se decide si el insumo sigue aqui o ya esta listo. */
  alSalir: () => void;
  bloqueado: boolean;
}) {
  if (insumos.length === 0) return null;
  return (
    <section aria-labelledby="con-atencion" className="space-y-3">
      <h2 id="con-atencion" className="text-base font-medium">
        {pendientes === 0
          ? "Todo resuelto: ya puedes confirmar"
          : pendientes === 1
            ? "1 insumo necesita tu atención"
            : `${pendientes} insumos necesitan tu atención`}
      </h2>
      <ul className="space-y-3">
        {insumos.map((i) => (
          <Tarjeta
            key={i.productRef}
            original={i}
            edicion={ediciones[i.productRef]}
            editar={(p, mover) => editar(i.productRef, p, mover)}
            alSalir={alSalir}
            bloqueado={bloqueado}
          />
        ))}
      </ul>
    </section>
  );
}

function Tarjeta({
  original,
  edicion,
  editar,
  alSalir,
  bloqueado,
}: {
  original: InsumoDelPedido;
  edicion: Edicion | undefined;
  editar: (parcial: Partial<Edicion>, mover?: boolean) => void;
  alSalir: () => void;
  bloqueado: boolean;
}) {
  const i = conConteo(original, edicion);
  const atencion = atencionDe(original, edicion);
  // Tarea 4: la sede escribe en su unidad de compra; las reglas siguen en la del POS.
  const pide = cantidadPedida(edicion, factorDeCompra(original)) ?? 0;
  const razon = (edicion?.justificacion ?? "").trim();
  const razones: readonly string[] =
    atencion === "minimo" ? RAZONES_PARA_PEDIR_MENOS : RAZONES_PARA_PEDIR_MAS;
  const [otra, setOtra] = useState(razon !== "" && !razones.includes(razon));
  const antesDeSuFecha = !!original.proximaEntrega;
  const seJustifica =
    atencion === "maximo" || atencion === "sugerido" || atencion === "minimo";
  const unidad = unidadEnQuePide(original);

  return (
    <li className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium">{i.nombre}</p>
          <p className="text-sm text-muted-foreground">
            {antesDeSuFecha
              ? original.detalle
              : i.sugerido > 0
                ? `Sugerimos ${enSuUnidad(original, i.sugerido)}.`
                : "No sugerimos pedirlo esta semana."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
          {atencion === "sin-contar" && (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Tienes
              <CampoDeCantidad
                aria-label={`Tienes de ${i.nombre}`}
                placeholder="escribe"
                alerta
                value={edicion?.contado ?? ""}
                disabled={bloqueado}
                onCambio={(v) => editar({ contado: v })}
                onBlur={alSalir}
              />
            </label>
          )}
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            Vas a pedir
            <CampoDeCantidad
              aria-label={`Pedir de ${i.nombre}`}
              placeholder="0"
              alerta={atencion !== null}
              value={edicion?.cantidad ?? ""}
              disabled={bloqueado}
              onCambio={(v) => editar({ cantidad: v })}
              onBlur={alSalir}
            />
            <span className="min-w-8 text-xs">{unidad}</span>
          </label>
        </div>
      </div>

      {atencion ? (
        <p
          className={cn(
            "rounded-lg px-3 py-2 text-sm",
            "bg-[var(--warning,#b45309)]/10 text-amber-900 dark:text-amber-100",
          )}
        >
          {aviso(atencion, i, pide)}
        </p>
      ) : (
        <p className="rounded-lg bg-[var(--success)]/10 px-3 py-2 text-sm text-[var(--success)]">
          Ya no hay nada que explicar.
        </p>
      )}

      {atencion === "fuera-de-fecha" && (
        <div
          role="group"
          aria-label={`Razón de ${i.nombre}`}
          className="flex flex-wrap items-center gap-2"
        >
          <Pastilla
            disabled={bloqueado}
            onClick={() => editar({ cantidad: "", justificacion: "" }, true)}
          >
            Quitar del pedido
          </Pastilla>
          <Pastilla
            activa={otra || razon !== ""}
            disabled={bloqueado}
            onClick={() => setOtra(true)}
          >
            Pedirlo y explicar por qué
          </Pastilla>
          {(otra || razon !== "") && (
            <Input
              aria-label={`Justificación de ${i.nombre}`}
              placeholder="¿Por qué lo necesitas antes de su fecha?"
              value={edicion?.justificacion ?? ""}
              maxLength={500}
              disabled={bloqueado}
              onChange={(e) => editar({ justificacion: e.target.value })}
              className="basis-full"
            />
          )}
        </div>
      )}

      {seJustifica && (
        <div
          role="group"
          aria-label={`Razón de ${i.nombre}`}
          className="flex flex-wrap items-center gap-2"
        >
          {razones.map((r) => (
            <Pastilla
              key={r}
              activa={razon === r}
              disabled={bloqueado}
              onClick={() => {
                setOtra(false);
                editar({ justificacion: razon === r ? "" : r }, true);
              }}
            >
              {r}
            </Pastilla>
          ))}
          <Pastilla
            activa={otra}
            disabled={bloqueado}
            onClick={() => {
              if (!otra && razones.includes(razon)) editar({ justificacion: "" });
              setOtra(!otra);
            }}
          >
            Otra razón
          </Pastilla>
          {atencion !== "minimo" && (
            <button
              type="button"
              disabled={bloqueado}
              className="px-2 text-sm font-medium text-destructive underline-offset-4 hover:underline disabled:opacity-50"
              onClick={() =>
                editar(
                  {
                    cantidad: i.sugerido > 0 ? texto(enCompra(original, i.sugerido)) : "",
                    justificacion: "",
                  },
                  true,
                )
              }
            >
              {i.sugerido > 0
                ? `Volver a ${texto(i.sugerido)}`
                : "Quitar del pedido"}
            </button>
          )}
          {atencion === "minimo" && i.sugerido > pide && (
            <button
              type="button"
              disabled={bloqueado}
              className="px-2 text-sm font-medium text-destructive underline-offset-4 hover:underline disabled:opacity-50"
              onClick={() =>
                editar({ cantidad: texto(enCompra(original, i.sugerido)), justificacion: "" }, true)
              }
            >
              Pedir {texto(i.sugerido)}
            </button>
          )}
          {otra && (
            <Input
              aria-label={`Justificación de ${i.nombre}`}
              placeholder={
                atencion === "minimo"
                  ? "¿Por qué pides menos?"
                  : "¿Por qué pides más?"
              }
              value={razones.includes(razon) ? "" : (edicion?.justificacion ?? "")}
              maxLength={500}
              disabled={bloqueado}
              onChange={(e) => editar({ justificacion: e.target.value })}
              className="basis-full"
            />
          )}
        </div>
      )}
    </li>
  );
}

function aviso(atencion: Atencion, i: InsumoDelPedido, pide: number): string {
  switch (atencion) {
    case "invalida":
      return "Escribe la cantidad solo con números.";
    case "sin-contar":
      return "Primero escribe cuánto tienes: con eso se calcula lo que hay que pedir.";
    case "maximo":
      return `Pasa de tu máximo: puedes pedir hasta ${enSuUnidad(i, i.tope ?? 0)}. Cuéntale a Compras por qué.`;
    case "minimo":
      return `Con lo que pides quedas en ${cantidad(Math.max(0, i.existencia) + pide, i.unidad)}, por debajo de tu mínimo (${cantidad(i.minimo ?? 0, i.unidad)}). Cuéntale a Compras por qué.`;
    case "fuera-de-fecha":
      return "Lo pides antes de su fecha. Compras recibe una alerta.";
    case "sugerido":
      return i.sugerido > 0
        ? `Pides ${enSuUnidad(i, pide - i.sugerido)} más de lo sugerido. Cuéntale a Compras por qué.`
        : "No sugerimos pedir este insumo. Cuéntale a Compras por qué lo pides.";
  }
}
