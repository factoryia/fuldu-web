"use client";

import { CheckCircle2 } from "lucide-react";

import type { Revision } from "@/lib/pedido-de-abastecimiento";
import { Button } from "@/components/ui/button";
import { fechaLarga } from "./comunes";

/**
 * El resumen del pedido y el boton de confirmar (mockup 2, 12 nov 2026).
 * Confirmar queda bloqueado hasta resolver lo pendiente, y si el servidor
 * rechaza el pedido el motivo sale aqui, junto al boton: arriba no lo veia
 * nadie y parecia enviado (Al Carbon, 30 oct 2026).
 */
export function ResumenDelPedido({
  revision,
  cambios,
  datosAl,
  datosViejos,
  nota,
  alCambiarNota,
  extraordinario,
  alCambiarExtraordinario,
  puedeEnviar,
  enviando,
  enviado,
  errorAlEnviar,
  alConfirmar,
  alVolverAContar,
}: {
  revision: Revision;
  /** En cuantos insumos la sede pide algo distinto de lo sugerido. */
  cambios: number;
  /** Hasta que dia llegan los datos del POS. */
  datosAl: string | null;
  datosViejos: boolean;
  nota: string;
  alCambiarNota: (v: string) => void;
  extraordinario: boolean;
  alCambiarExtraordinario: (v: boolean) => void;
  puedeEnviar: boolean;
  enviando: boolean;
  enviado: boolean;
  errorAlEnviar: string | null;
  alConfirmar: () => void;
  /** Si el pedido tiene insumos que se cuentan a mano: vuelve al paso de contar. */
  alVolverAContar?: () => void;
}) {
  const porResolver = revision.pendientes.size;
  return (
    <aside
      data-resumen
      aria-labelledby="resumen-del-pedido"
      className="space-y-4 rounded-xl border border-border bg-card p-4 lg:sticky lg:top-4"
    >
      <h2 id="resumen-del-pedido" className="text-base font-medium">
        Resumen del pedido
      </h2>
      <dl className="space-y-2 text-sm">
        <Renglon titulo="Insumos que pides" valor={String(revision.pedidos)} />
        <Renglon titulo="Con cambios tuyos" valor={String(cambios)} />
        <Renglon
          titulo="Datos del POS"
          valor={datosAl ? fechaLarga(datosAl) : "—"}
          aviso={datosViejos}
        />
      </dl>

      <label className="block space-y-1.5 text-sm">
        <span className="font-medium">Nota para Compras (opcional)</span>
        <textarea
          aria-label="Nota del pedido"
          rows={3}
          maxLength={1000}
          value={nota}
          disabled={enviado}
          onChange={(e) => alCambiarNota(e.target.value)}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:opacity-50"
        />
      </label>

      {/* En el celular el estado y Confirmar van fijos abajo, como en la pantalla anterior: al final de la pagina quedaban varias pantallas abajo. */}
      <div className="fixed inset-x-0 bottom-0 z-20 space-y-2 border-t border-border bg-background/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:static lg:z-auto lg:space-y-4 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <div aria-live="polite" className="text-sm">
          {errorAlEnviar ? (
            <p
              role="alert"
              className="rounded-lg bg-destructive/8 px-3 py-2 font-medium text-destructive"
            >
              No se envió: {errorAlEnviar}
            </p>
          ) : enviado ? (
            <p className="rounded-lg bg-[var(--success)]/10 px-3 py-2 font-medium text-[var(--success)]">
              Enviado a la bodega: ya está en Control.
            </p>
          ) : revision.invalidos.length > 0 ? (
            <p className="rounded-lg bg-destructive/8 px-3 py-2 text-destructive">
              Revisa la cantidad de: {revision.invalidos.join(", ")}.
            </p>
          ) : porResolver > 0 ? (
            <p className="rounded-lg bg-[var(--warning,#b45309)]/10 px-3 py-2 text-amber-900 dark:text-amber-100">
              {porResolver === 1
                ? "Resuelve el insumo de arriba para confirmar."
                : `Resuelve los ${porResolver} insumos de arriba para confirmar.`}
            </p>
          ) : revision.pedidos === 0 ? (
            <p className="text-muted-foreground">Todavía no pides ningún insumo.</p>
          ) : null}
        </div>
        <Button
          size="lg"
          className="w-full"
          onClick={alConfirmar}
          disabled={!puedeEnviar}
          loading={enviando}
        >
          {enviado ? (
            <>
              <CheckCircle2 aria-hidden /> Enviado
            </>
          ) : extraordinario ? (
            "Confirmar refuerzo"
          ) : (
            "Confirmar pedido"
          )}
        </Button>
      </div>

      <div className="space-y-2">
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          aria-pressed={extraordinario}
          disabled={enviado}
          onClick={() => alCambiarExtraordinario(!extraordinario)}
        >
          {extraordinario
            ? "Volver al pedido de la semana"
            : "Pedir un refuerzo urgente"}
        </Button>
        {extraordinario && (
          <p className="text-xs text-muted-foreground">
            Va como refuerzo fuera del ciclo: Compras lo revisa aparte, sin
            esperar el consolidado, y no reemplaza el pedido de la semana.
          </p>
        )}
        {alVolverAContar && !enviado && (
          <button
            type="button"
            onClick={alVolverAContar}
            className="block w-full pt-1 text-center text-sm font-medium text-destructive underline underline-offset-4"
          >
            Volver a contar
          </button>
        )}
      </div>
    </aside>
  );
}

function Renglon({
  titulo,
  valor,
  aviso = false,
}: {
  titulo: string;
  valor: string;
  aviso?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{titulo}</dt>
      <dd
        className={
          aviso
            ? "font-medium text-[var(--warning,#b45309)]"
            : "font-medium tabular-nums"
        }
      >
        {valor}
      </dd>
    </div>
  );
}
