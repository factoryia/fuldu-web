"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

import { cantidad, duracion, unidadCorta } from "@/lib/inventario";
import {
  atencionDe,
  coincide,
  conConteo,
  faltaContar,
  seCuentaAMano,
  type Edicion,
  type Ediciones,
  enSuUnidad,
  factorDeCompra,
  unidadEnQuePide,
} from "@/lib/pedido-de-abastecimiento";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CalendarioDeFrecuencia } from "@/components/abastecimiento/calendario-de-frecuencia";
import type {
  FrecuenciaFueraDeFecha,
  InsumoDelMaestro,
  InsumoDelPedido,
  ModalidadDelInsumo,
  PedidoSugerido,
} from "@/types";
import {
  CampoDeCantidad,
  MODALIDAD,
  diaDeLaSemana,
  fechaCorta,
  fechaLarga,
  modalidadDe,
} from "./comunes";

/** Cuantos se ven sin desplegar: lo listo no hay que leerlo entero. */
const A_LA_VISTA = 8;

const COLUMNAS =
  "sm:grid-cols-[minmax(0,2fr)_6.5rem_6rem_6rem_9rem_1.25rem]";

/**
 * Lo que ya esta listo: viene con lo sugerido y la sede solo lo cambia si hace
 * falta (mockup 2, 12 nov 2026). Plegado a los primeros, con buscador y con el
 * filtro por origen: del POS, contado o por fecha.
 */
export function InsumosListos({
  pedido,
  insumos,
  ediciones,
  hayAtencion,
  frecuencias,
  editar,
  alSalir,
  alElegirFecha,
  antesDeSuFecha,
  alPedirAntes,
  bloqueado,
}: {
  pedido: PedidoSugerido;
  /** Los que no estan arriba pidiendo atencion. */
  insumos: InsumoDelPedido[];
  ediciones: Ediciones;
  hayAtencion: boolean;
  frecuencias: InsumoDelMaestro[];
  editar: (ref: string, parcial: Partial<Edicion>) => void;
  alSalir: () => void;
  alElegirFecha: (domingo: string) => void;
  /** ABA-18: lo de frecuencia que no toca esta semana y todavia no se agrego. */
  antesDeSuFecha: FrecuenciaFueraDeFecha[];
  alPedirAntes: (insumo: FrecuenciaFueraDeFecha) => void;
  bloqueado: boolean;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [porModalidad, setPorModalidad] = useState<ModalidadDelInsumo | null>(
    null,
  );
  const [todos, setTodos] = useState(false);
  const [abierto, setAbierto] = useState<string | null>(null);

  const conteo = useMemo(() => {
    const c: Record<ModalidadDelInsumo, number> = {
      KARDEX: 0,
      MANUAL: 0,
      FRECUENCIA: 0,
    };
    for (const i of insumos) c[modalidadDe(i)]++;
    return c;
  }, [insumos]);

  const q = busqueda.trim();
  const filtradas = insumos.filter(
    (i) =>
      (!porModalidad || modalidadDe(i) === porModalidad) &&
      (!q || coincide(i.nombre, q)),
  );
  const filtrando = !!q || porModalidad !== null;
  const filas =
    todos || filtrando ? filtradas : filtradas.slice(0, A_LA_VISTA);
  const restantes = filtradas.length - filas.length;
  const dia = diaDeLaSemana(pedido.fechaPedido);

  return (
    <section aria-labelledby="insumos-listos" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="insumos-listos" className="text-base font-medium">
          {hayAtencion ? "Lo demás está listo: " : "Listo: "}
          {insumos.length} {insumos.length === 1 ? "insumo" : "insumos"}
        </h2>
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="De dónde sale lo sugerido"
        >
          {(Object.keys(MODALIDAD) as ModalidadDelInsumo[]).map((m) =>
            conteo[m] === 0 &&
            !(
              m === "FRECUENCIA" &&
              // Aunque ya se hayan agregado todos: el filtro no desaparece estando abierto.
              (frecuencias.length > 0 || (pedido.fueraDeFecha ?? []).length > 0)
            ) ? null : (
              <button
                key={m}
                type="button"
                aria-pressed={porModalidad === m}
                onClick={() => setPorModalidad(porModalidad === m ? null : m)}
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-medium",
                  MODALIDAD[m].clase,
                  porModalidad === m && "ring-2 ring-current",
                )}
              >
                {m === "MANUAL" ? "Contados" : MODALIDAD[m].titulo} ·{" "}
                {conteo[m]}
              </button>
            ),
          )}
        </div>
      </div>

      {porModalidad === "FRECUENCIA" && (
        <div className="space-y-2 rounded-xl border border-border p-4">
          {conteo.FRECUENCIA === 0 && (
            <p className="text-sm">
              En el pedido del{" "}
              <span className="font-medium">
                {fechaLarga(pedido.fechaPedido)}
              </span>{" "}
              no entra ningún insumo por frecuencia: no les toca esa semana.
              Abajo están las próximas semanas; con «Ver ese pedido» se abre el
              pedido de ese domingo.
            </p>
          )}
          {antesDeSuFecha.length > 0 && (
            <div className="space-y-2">
              <div>
                <h3 className="text-sm font-medium">
                  ¿Necesitas alguno antes de su fecha?
                </h3>
                <p className="text-sm text-muted-foreground">
                  No les toca esta semana. Puedes pedirlos si explicas por qué;
                  Compras decide si los envía.
                </p>
              </div>
              <ul className="divide-y divide-border rounded-lg border border-border">
                {antesDeSuFecha.map((f) => (
                  <li
                    key={f.productRef}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                  >
                    <span className="min-w-0 text-sm">
                      <span className="font-medium">{f.nombre}</span>
                      <span className="block text-xs text-muted-foreground">
                        Se envía {f.cadaCuanto} · le toca el{" "}
                        {fechaLarga(f.proximaEntrega)}
                      </span>
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={bloqueado}
                      aria-label={`Pedir ${f.nombre} antes de su fecha`}
                      onClick={() => alPedirAntes(f)}
                    >
                      Pedir antes
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <CalendarioDeFrecuencia
            insumos={frecuencias}
            onElegir={alElegirFecha}
          />
        </div>
      )}

      <Input
        type="search"
        placeholder="Buscar insumo"
        aria-label="Buscar insumo"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div
          className={cn(
            "hidden gap-3 border-b border-border px-4 py-2 text-xs uppercase tracking-wide text-muted-foreground sm:grid",
            COLUMNAS,
          )}
        >
          <span>Insumo</span>
          <span className="text-right">Tienes</span>
          <span className="text-right">Vendiste</span>
          <span className="text-right">Sugerimos</span>
          <span className="text-right">Vas a pedir</span>
          <span />
        </div>
        {filas.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            {q ? "Ningún insumo con ese nombre." : "Nada en este grupo."}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {filas.map((i) => (
              <Fila
                key={i.productRef}
                original={i}
                edicion={ediciones[i.productRef]}
                dia={dia}
                abierto={abierto === i.productRef}
                alternar={() =>
                  setAbierto(abierto === i.productRef ? null : i.productRef)
                }
                editar={(p) => editar(i.productRef, p)}
                alSalir={alSalir}
                bloqueado={bloqueado}
              />
            ))}
          </ul>
        )}
        {restantes > 0 && (
          <button
            type="button"
            onClick={() => setTodos(true)}
            className="w-full border-t border-border px-4 py-3 text-left text-sm font-medium text-destructive hover:bg-muted/40"
          >
            Ver los {restantes} restantes
          </button>
        )}
      </div>
    </section>
  );
}

function Fila({
  original,
  edicion,
  dia,
  abierto,
  alternar,
  editar,
  alSalir,
  bloqueado,
}: {
  original: InsumoDelPedido;
  edicion: Edicion | undefined;
  dia: string;
  abierto: boolean;
  alternar: () => void;
  editar: (parcial: Partial<Edicion>) => void;
  alSalir: () => void;
  bloqueado: boolean;
}) {
  // ABA-07: si se cuenta a mano, todo se calcula con lo que escribio la sede.
  const i = conConteo(original, edicion);
  const modalidad = modalidadDe(original);
  const porContar = faltaContar(original, edicion);
  // Mientras escribe sigue aqui; al salir del campo sube a "necesitan tu atencion".
  const pideAtencion = atencionDe(original, edicion) !== null;
  const unidad = unidadCorta(i.unidad);
  // Tarea 4: la sede pide en su unidad de compra (paquetes).
  const unidadPide = unidadEnQuePide(original);
  const trae = factorDeCompra(original);

  return (
    <li className={cn(pideAtencion && "bg-amber-50/60 dark:bg-amber-950/20")}>
      <div
        className={cn(
          "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-4 py-3",
          COLUMNAS,
        )}
      >
        <button
          type="button"
          onClick={alternar}
          aria-expanded={abierto}
          aria-label={`Detalle de ${i.nombre}`}
          className="min-w-0 text-left"
        >
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-sm font-medium">{i.nombre}</span>
            {i.estado === "PEDIR_YA" && (
              <Badge
                variant="danger"
                title={`Se acaba antes del ${dia}: conviene un refuerzo`}
              >
                Urgente
              </Badge>
            )}
          </span>
          <span className="block text-xs text-muted-foreground">
            {MODALIDAD[modalidad].titulo} · {trae > 1 ? `${unidadPide} de ${cantidad(trae, i.unidad)}` : unidad}
            {i.consumoPasaMaximo && " · se gasta más que su máximo"}
          </span>
        </button>

        <span className="col-start-1 row-start-2 flex items-center gap-2 text-sm tabular-nums sm:col-start-auto sm:row-start-auto sm:justify-end">
          <span className="text-xs text-muted-foreground sm:hidden">Tienes</span>
          {seCuentaAMano(original) ? (
            <CampoDeCantidad
              aria-label={`Tienes de ${i.nombre}`}
              title="Se cuenta a mano: escribe lo que hay"
              placeholder={
                modalidad === "MANUAL"
                  ? "escribe"
                  : String(Math.max(0, original.existencia)).replace(".", ",")
              }
              alerta={porContar}
              className="font-normal"
              value={edicion?.contado ?? ""}
              disabled={bloqueado}
              onCambio={(v) => editar({ contado: v })}
              onBlur={alSalir}
            />
          ) : modalidad === "FRECUENCIA" ? (
            <span className="text-muted-foreground">no aplica</span>
          ) : (
            cantidad(Math.max(0, i.existencia), i.unidad)
          )}
        </span>

        <span className="hidden text-right text-sm tabular-nums sm:block">
          {modalidad === "KARDEX" ? (
            cantidad(i.semanaAnterior, i.unidad)
          ) : (
            <span className="text-muted-foreground">no aplica</span>
          )}
        </span>
        <span className="hidden text-right text-sm tabular-nums text-muted-foreground sm:block">
          {i.sugerido > 0 ? enSuUnidad(original, i.sugerido) : "—"}
        </span>

        <span className="col-start-2 row-span-2 row-start-1 flex flex-col items-end gap-0.5 sm:col-start-auto sm:row-span-1 sm:row-start-auto">
          <span className="flex items-center gap-1">
            <CampoDeCantidad
              aria-label={`Pedir de ${i.nombre}`}
              placeholder={porContar ? "—" : "0"}
              title={porContar ? "Primero escribe lo que tienes" : undefined}
              alerta={pideAtencion}
              value={edicion?.cantidad ?? ""}
              disabled={
                bloqueado || (porContar && !(edicion?.cantidad ?? "").trim())
              }
              onCambio={(v) => editar({ cantidad: v })}
              onBlur={alSalir}
            />
            <span
              className="min-w-8 text-xs text-muted-foreground"
              title={trae > 1 ? `1 ${unidadPide} = ${cantidad(trae, i.unidad)}` : undefined}
            >
              {unidadPide}
            </span>
          </span>
          {i.sugerido > 0 && (
            <span className="text-xs text-muted-foreground sm:hidden">
              sugerido {enSuUnidad(original, i.sugerido)}
            </span>
          )}
        </span>

        <button
          type="button"
          onClick={alternar}
          aria-hidden
          tabIndex={-1}
          className="hidden text-muted-foreground sm:block"
        >
          <ChevronDown
            className={cn("size-4 transition-transform", abierto && "rotate-180")}
            aria-hidden
          />
        </button>
      </div>

      {abierto && <Detalle insumo={i} original={original} />}
    </li>
  );
}

/** De donde sale lo sugerido de un insumo: lo que antes estaba siempre a la vista. */
function Detalle({
  insumo: i,
  original,
}: {
  insumo: InsumoDelPedido;
  original: InsumoDelPedido;
}) {
  const leQueda =
    modalidadDe(original) !== "KARDEX"
      ? null
      : i.dias === null
        ? i.porLimite
          ? "Por debajo de su mínimo"
          : "Sin consumo medido"
        : i.dias <= 0
          ? "Agotado"
          : `${duracion(i.dias)}${i.seAcabaEl && i.estado !== "ALCANZA" ? ` · hasta el ${fechaCorta(i.seAcabaEl)}` : ""}`;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 bg-muted/30 px-4 py-3 text-sm sm:grid-cols-4">
      {original.detalle && (
        <p className="col-span-full text-xs text-muted-foreground">
          {original.detalle}
        </p>
      )}
      {leQueda && <Dato titulo="Le alcanza para" valor={leQueda} />}
      <Dato
        titulo="Necesita por semana"
        valor={
          i.necesitaSemana > 0
            ? cantidad(i.necesitaSemana, i.unidad)
            : "sin consumo medido"
        }
      />
      <Dato
        titulo="Gasta al día"
        valor={
          i.consumoDiario > 0 ? `~${cantidad(i.consumoDiario, i.unidad)}` : "—"
        }
      />
      <Dato
        titulo="Misma semana del año pasado"
        valor={
          i.mismaSemanaAnioAnterior === null
            ? "sin datos"
            : cantidad(i.mismaSemanaAnioAnterior, i.unidad)
        }
      />
      <Dato
        titulo="Mínimo"
        valor={i.minimo === null ? "sin mínimo" : cantidad(i.minimo, i.unidad)}
      />
      <Dato
        titulo="Máximo"
        valor={i.maximo === null ? "sin máximo" : cantidad(i.maximo, i.unidad)}
      />
      <Dato
        titulo="Puede pedir hasta"
        valor={i.tope === null ? "sin tope" : cantidad(i.tope, i.unidad)}
      />
      <Dato
        titulo="Sin justificar, hasta"
        valor={i.normalHasta === null ? "—" : cantidad(i.normalHasta, i.unidad)}
      />
      <Dato
        titulo="La planta le mandó (sem. anterior)"
        valor={cantidad(i.trasladadoSemanaAnterior, i.unidad)}
      />
      {i.existencia < 0 && (
        <p className="col-span-full text-xs text-destructive">
          El POS tiene la existencia en negativo (
          {cantidad(i.existencia, i.unidad)}): se cuenta como cero. Conviene
          revisar el conteo.
        </p>
      )}
    </dl>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{titulo}</dt>
      <dd className="tabular-nums">{valor}</dd>
    </div>
  );
}
