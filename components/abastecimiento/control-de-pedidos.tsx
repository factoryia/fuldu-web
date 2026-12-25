"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";

import {
  ACCIONES_DE_CONTROL,
  type AccionesDeControl,
} from "@/lib/acciones-de-abastecimiento";
import { cantidad } from "@/lib/inventario";
import { numero } from "@/lib/minimos-y-maximos";
import { soloCantidad } from "@/lib/pedido-de-abastecimiento";
import {
  CAMINO,
  NOMBRE_DEL_ESTADO,
  admiteNumero,
  numeroDeTraslado,
  conLoQueSale,
  porAlistar,
  soloNumeroDeTraslado,
} from "@/lib/traslado-del-pedido";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SelectNative } from "@/components/ui/select-native";
import { Spinner } from "@/components/ui/spinner";
import { Tabs } from "@/components/ui/tabs";
import type {
  EstadoDelPedido,
  PasoDelTraslado,
  PedidoDeAbastecimiento,
  ResumenDelPedido,
} from "@/types";
import { ESTADO_DEL_PEDIDO as ESTADO } from "./comunes";
import { ConsolidadoParaBodega } from "./consolidado-para-bodega";
import { PedidosPorDespacho } from "./pedidos-por-despacho";

const dia = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

const cuando = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("es-CO", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";

/**
 * Control de los pedidos de abastecimiento (Al Carbon, daily del 23 de octubre
 * de 2026; spec del 24 de octubre; rediseno del 12 de noviembre). Compras
 * trabaja «Por despacho»: elige las sedes que salen juntas, decide lo que se
 * salio de lo normal y aprueba todo de una vez. «Todos los pedidos» es la
 * lista de siempre, pedido por pedido: ahi se devuelve uno, se atienden los
 * refuerzos y la bodega registra lo que despacho. El consolidado con la forma
 * del Excel sigue en su pestana. Todo queda para la auditoria.
 */
type Pestana = "despacho" | "pedidos" | "consolidado";

export function ControlDePedidos({
  businessId,
  pedidos,
  puedeDecidir,
  puedeDespachar = puedeDecidir,
  acciones = ACCIONES_DE_CONTROL,
  alIrABodega,
}: {
  businessId: string;
  pedidos: ResumenDelPedido[];
  /** APPROVE_PEDIDOS_ABASTECIMIENTO: aprobar o devolver. */
  puedeDecidir: boolean;
  /** DISPATCH_PEDIDOS_ABASTECIMIENTO (permisos v2). Sin pasarlo, lo mismo que puedeDecidir. */
  puedeDespachar?: boolean;
  acciones?: AccionesDeControl;
  /** Solo la demostracion: alli la bodega es otra pestana y no la pantalla /bodega. */
  alIrABodega?: () => void;
}) {
  const [pestana, setPestana] = useState<Pestana>("despacho");

  return (
    <div className="space-y-4">
      <Tabs
        tabs={[
          { id: "despacho", label: "Por despacho" },
          { id: "pedidos", label: "Todos los pedidos" },
          { id: "consolidado", label: "Consolidado para la bodega" },
        ]}
        active={pestana}
        onChange={(id) => setPestana(id as Pestana)}
      />
      {pestana === "despacho" ? (
        pedidos.length === 0 ? (
          <ComoFunciona />
        ) : (
          <PedidosPorDespacho
            businessId={businessId}
            pedidos={pedidos}
            puedeDecidir={puedeDecidir}
            acciones={acciones}
            alVerTodos={() => setPestana("pedidos")}
            alIrABodega={alIrABodega}
          />
        )
      ) : pestana === "pedidos" ? (
        <Pedidos
          businessId={businessId}
          pedidos={pedidos}
          puedeDecidir={puedeDecidir}
          puedeDespachar={puedeDespachar}
          acciones={acciones}
        />
      ) : (
        <ConsolidadoParaBodega
          businessId={businessId}
          pedidos={pedidos}
          acciones={acciones}
        />
      )}
    </div>
  );
}

function Pedidos({
  businessId,
  pedidos,
  puedeDecidir,
  puedeDespachar,
  acciones,
}: {
  businessId: string;
  pedidos: ResumenDelPedido[];
  puedeDecidir: boolean;
  puedeDespachar: boolean;
  acciones: AccionesDeControl;
}) {
  const [estado, setEstado] = useState<EstadoDelPedido | "">("");
  const [sede, setSede] = useState("");
  const [abierto, setAbierto] = useState<string | null>(null);

  const sedes = useMemo(
    () =>
      [...new Map(pedidos.map((p) => [p.sede, p.sedeName])).entries()].sort(
        (a, b) => a[1].localeCompare(b[1]),
      ),
    [pedidos],
  );
  const filas = pedidos.filter(
    (p) => (!estado || p.status === estado) && (!sede || p.sede === sede),
  );
  const porAprobar = pedidos.filter((p) => p.status === "ENVIADO").length;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <SelectNative
          aria-label="Estado"
          className="w-44"
          value={estado}
          onChange={(e) => setEstado(e.target.value as EstadoDelPedido | "")}
        >
          <option value="">Todos los estados</option>
          <option value="ENVIADO">Por aprobar</option>
          <option value="APROBADO">Aprobados</option>
          <option value="DEVUELTO">Devueltos</option>
          <option value="TRASLADO_GUARDADO">Traslado guardado</option>
          <option value="ALISTADO">Alistados</option>
          <option value="DESPACHADO">Enviados a la sede</option>
          <option value="RECIBIDO">Recibidos</option>
        </SelectNative>
        <SelectNative
          aria-label="Sede"
          className="w-64"
          value={sede}
          onChange={(e) => setSede(e.target.value)}
        >
          <option value="">Todas las sedes</option>
          {sedes.map(([id, nombre]) => (
            <option key={id} value={id}>
              {nombre}
            </option>
          ))}
        </SelectNative>
        {porAprobar > 0 && (
          <span className="ml-auto text-sm text-[var(--warning,#b45309)]">
            {porAprobar}{" "}
            {porAprobar === 1 ? "pedido espera" : "pedidos esperan"} tu decisión
          </span>
        )}
      </div>

      {pedidos.length === 0 ? (
        <ComoFunciona />
      ) : filas.length === 0 ? (
        <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          Ningún pedido con ese filtro.
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {filas.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setAbierto(p.id)}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left hover:bg-muted/40 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.2fr)_6rem_8rem]"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 truncate text-sm font-medium">
                    {p.sedeName}
                    {p.extraordinario && (
                      <Badge variant="warning">Extraordinario</Badge>
                    )}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {p.extraordinario ? "Refuerzo del" : "Pedido del"} {dia(p.orderDate)}
                  </span>
                </span>
                <span className="col-start-1 row-start-2 text-xs text-muted-foreground sm:col-start-auto sm:row-start-auto">
                  {p.createdByName ?? "—"} · {cuando(p.createdAt)}
                </span>
                <span className="hidden text-right text-sm tabular-nums sm:block">
                  {p.lines} insumos
                  {p.exceedingLines > 0 && (
                    <span className="block text-xs text-[var(--warning,#b45309)]">
                      {p.exceedingLines}{" "}
                      {p.exceedingLines === 1 ? "justificado" : "justificados"}
                    </span>
                  )}
                </span>
                <span className="col-start-2 row-span-2 row-start-1 flex justify-end sm:col-start-auto sm:row-span-1 sm:row-start-auto">
                  <Badge variant={ESTADO[p.status].variante}>
                    {ESTADO[p.status].texto}
                  </Badge>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {abierto && (
        <DetalleDelPedido
          businessId={businessId}
          pedidoId={abierto}
          puedeDecidir={puedeDecidir}
          puedeDespachar={puedeDespachar}
          acciones={acciones}
          onClose={() => setAbierto(null)}
        />
      )}
    </>
  );
}

/**
 * Lo que se ve mientras ninguna sede ha enviado nada: de donde salen los
 * pedidos y que hacer, en tres pasos, con la puerta directa a cada uno.
 */
function ComoFunciona() {
  const pasos = [
    {
      titulo: "La sede arma su pedido",
      texto:
        "En Abastecimiento elige la sede. El sistema ya calcula lo que hay que pedir; la sede lo ajusta si hace falta y pulsa «Confirmar pedido».",
    },
    {
      titulo: "Llega aquí, a Control",
      texto:
        "Los pedidos enviados aparecen aquí, por día de pedido. Eliges las sedes que salen juntas, decides lo que se salió de lo normal y apruebas.",
    },
    {
      titulo: "Se suma para la bodega",
      texto:
        "En «Consolidado para la bodega» ves lo que piden todas las sedes sumado por insumo, contra lo que hay en la bodega.",
    },
  ];
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div>
        <h2 className="text-base font-medium">
          Todavía no ha llegado ningún pedido
        </h2>
        <p className="text-sm text-muted-foreground">
          Así funciona, en tres pasos:
        </p>
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {pasos.map((p, i) => (
          <li key={p.titulo} className="rounded-lg bg-muted/40 p-3">
            <span className="mb-1 flex size-6 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background">
              {i + 1}
            </span>
            <p className="text-sm font-medium">{p.titulo}</p>
            <p className="mt-1 text-xs text-muted-foreground">{p.texto}</p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/abastecimiento"
          className="inline-flex h-9 items-center rounded-lg bg-foreground px-4 text-sm font-medium text-background"
        >
          Ir a Abastecimiento y enviar un pedido
        </Link>
        <Link
          href="/abastecimiento/demo"
          className="inline-flex h-9 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted"
        >
          Ver una demostración con datos de ejemplo
        </Link>
      </div>
    </div>
  );
}

type Modo = null | "devolver" | "despachar";

/** La unidad del POS al lado de una casilla: "g", "und". Que nadie escriba kilos donde van gramos. */
function Unidad({ unidad }: { unidad: string | null }) {
  return (
    <span className="w-7 text-left text-xs text-muted-foreground">
      {cantidad(0, unidad).split(" ")[1]}
    </span>
  );
}

const texto = (n: number) => String(n).replace(".", ",");

/** La cantidad escrita: coma decimal; vacio o no numerico es null. */
function leer(v: string | undefined): number | null {
  const n = numero(v);
  return n === null || Number.isNaN(n) || n < 0 ? null : n;
}

function DetalleDelPedido({
  businessId,
  pedidoId,
  puedeDecidir,
  puedeDespachar,
  acciones,
  onClose,
}: {
  businessId: string;
  pedidoId: string;
  puedeDecidir: boolean;
  puedeDespachar: boolean;
  acciones: AccionesDeControl;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pedido, setPedido] = useState<PedidoDeAbastecimiento | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modo, setModo] = useState<Modo>(null);
  const [nota, setNota] = useState("");
  /** Lo que compras aprueba (o la bodega despacha) de cada insumo, como texto editable. */
  const [cantidades, setCantidades] = useState<Record<string, string>>({});
  const [notasDeAjuste, setNotasDeAjuste] = useState<Record<string, string>>(
    {},
  );
  const [guardando, startGuardar] = useTransition();
  /** El numero del traslado del POS que escribe el auxiliar (tarea 7). */
  const [numero, setNumero] = useState("");
  const [notaDelPaso, setNotaDelPaso] = useState("");

  useEffect(() => {
    let vivo = true;
    void acciones.verPedido(businessId, pedidoId).then((r) => {
      if (!vivo) return;
      if (r.ok) {
        setPedido(r.datos);
        setCantidades(
          Object.fromEntries(
            r.datos.lines.map((l) => [l.productRef, texto(l.requested)]),
          ),
        );
      } else setError(r.message);
    });
    return () => {
      vivo = false;
    };
  }, [businessId, pedidoId, acciones]);

  const aprobando = pedido?.status === "ENVIADO" && puedeDecidir;
  const despachando = modo === "despachar";
  const invalidas = pedido
    ? pedido.lines
        .filter(
          (l) =>
            (aprobando || despachando) &&
            leer(cantidades[l.productRef]) === null,
        )
        .map((l) => l.productName)
    : [];

  function decidir(aprobar: boolean) {
    if (!pedido) return;
    const ajustes = aprobar
      ? pedido.lines.flatMap((l) => {
          const c = leer(cantidades[l.productRef]);
          if (c === null || c === l.requested) return [];
          return [
            {
              productRef: l.productRef,
              approved: c,
              note: notasDeAjuste[l.productRef]?.trim() || null,
            },
          ];
        })
      : undefined;
    startGuardar(async () => {
      const r = await acciones.decidirPedido(
        businessId,
        pedidoId,
        aprobar,
        aprobar ? undefined : nota,
        ajustes,
      );
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setError(null);
      setPedido(r.datos);
      setModo(null);
      setNota("");
      toast.success(
        aprobar
          ? ajustes && ajustes.length
            ? `Pedido aprobado con ${ajustes.length} ${ajustes.length === 1 ? "cambio" : "cambios"}.`
            : "Pedido aprobado."
          : "Pedido devuelto a la sede.",
      );
      router.refresh();
    });
  }

  function empezarDespacho() {
    if (!pedido) return;
    setCantidades(
      Object.fromEntries(
        pedido.lines.map((l) => [
          l.productRef,
          texto(l.approved ?? l.requested),
        ]),
      ),
    );
    setNota("");
    setModo("despachar");
  }

  function despachar() {
    if (!pedido) return;
    const despachado = pedido.lines.map((l) => ({
      productRef: l.productRef,
      dispatched: leer(cantidades[l.productRef]) ?? 0,
    }));
    startGuardar(async () => {
      const r = await acciones.despacharPedido(
        businessId,
        pedidoId,
        despachado,
        nota.trim() || undefined,
      );
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setError(null);
      setPedido(r.datos);
      setModo(null);
      toast.success("Despacho registrado.");
      router.refresh();
    });
  }

  /** Tarea 7: guardar el traslado (o corregir su numero), alistarlo o marcarlo recibido. */
  function paso(p: PasoDelTraslado) {
    if (!pedido) return;
    startGuardar(async () => {
      const r = await acciones.pasoDelTraslado(
        businessId,
        pedidoId,
        p,
        p === "TRASLADO_GUARDADO" ? numero : undefined,
        notaDelPaso.trim() || undefined,
      );
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setError(null);
      setPedido(r.datos);
      setNumero("");
      setNotaDelPaso("");
      toast.success(
        p === "TRASLADO_GUARDADO"
          ? pedido.transferNumber
            ? "Número del traslado corregido."
            : "Traslado guardado."
          : p === "ALISTADO"
            ? "Pedido alistado."
            : "Pedido recibido.",
      );
      router.refresh();
    });
  }

  const conAprobado =
    !!pedido &&
    (aprobando ||
      (pedido.status !== "ENVIADO" && pedido.status !== "DEVUELTO"));
  const conDespachado =
    !!pedido &&
    (despachando || conLoQueSale(pedido));
  const numeroValido = numeroDeTraslado(numero);

  return (
    <Dialog
      title={pedido ? `Pedido de ${pedido.sedeName}` : "Pedido"}
      description={pedido ? `Para el ${dia(pedido.orderDate)}` : undefined}
      onClose={onClose}
      size="xl"
    >
      <div className="w-full space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        {!pedido && !error && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner className="size-4" /> Abriendo el pedido…
          </div>
        )}
        {pedido && (
          <>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <Badge variant={ESTADO[pedido.status].variante}>
                {ESTADO[pedido.status].texto}
              </Badge>
              <span>
                Enviado por {pedido.createdByName ?? "—"} ·{" "}
                {cuando(pedido.createdAt)}
              </span>
              {pedido.dataUntil && (
                <span>Datos del POS al {dia(pedido.dataUntil)}</span>
              )}
              {pedido.transferNumber && (
                <span className="font-medium text-foreground">
                  Traslado del POS N.º {pedido.transferNumber}
                </span>
              )}
            </div>
            {CAMINO.includes(pedido.status) && (
              <ol
                aria-label="Camino del traslado"
                className="flex flex-wrap items-center gap-1 text-xs"
              >
                {CAMINO.map((e, i) => {
                  const hecho = CAMINO.indexOf(pedido.status) >= i;
                  return (
                    <li key={e} className="flex items-center gap-1">
                      {i > 0 && <span className="text-muted-foreground">→</span>}
                      <span
                        aria-current={pedido.status === e ? "step" : undefined}
                        className={cn(
                          "rounded-full px-2 py-0.5",
                          pedido.status === e
                            ? "bg-primary-solid text-primary-foreground"
                            : hecho
                              ? "bg-muted text-foreground"
                              : "text-muted-foreground",
                        )}
                      >
                        {NOMBRE_DEL_ESTADO[e]}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
            {pedido.note && (
              <p className="rounded-lg bg-muted/40 px-3 py-2 text-sm">
                <span className="text-muted-foreground">Nota de la sede: </span>
                {pedido.note}
              </p>
            )}
            {pedido.decidedAt && (
              <p className="text-sm text-muted-foreground">
                {pedido.status === "DEVUELTO" ? "Devuelto" : "Aprobado"} por{" "}
                {pedido.decidedByName ?? "—"} · {cuando(pedido.decidedAt)}
                {pedido.decisionNote && (
                  <span className="text-foreground">
                    {" "}
                    — {pedido.decisionNote}
                  </span>
                )}
              </p>
            )}
            {pedido.dispatchedAt && (
              <p className="text-sm text-muted-foreground">
                Alistado por {pedido.dispatchedByName ?? "—"} ·{" "}
                {cuando(pedido.dispatchedAt)}
                {pedido.dispatchNote && (
                  <span className="text-foreground">
                    {" "}
                    — {pedido.dispatchNote}
                  </span>
                )}
              </p>
            )}
            {aprobando && (
              <p className="text-sm text-muted-foreground">
                Revisa cada insumo. Si hace falta, cambia la cantidad en{" "}
                <span className="font-medium text-foreground">Aprobar</span>{" "}
                (queda registrado quién la cambió, antes y después) y pulsa{" "}
                <span className="font-medium text-foreground">
                  Aprobar pedido
                </span>
                .
              </p>
            )}
            {despachando && (
              <p className="text-sm text-muted-foreground">
                Escribe lo que de verdad sale de la bodega de cada insumo. Si no
                hay suficiente, pon lo que mandas: la diferencia queda
                registrada.
              </p>
            )}

            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Insumo</th>
                    <th className="px-3 py-2 text-right font-medium">Hay</th>
                    <th className="px-3 py-2 text-right font-medium">
                      Sugerido
                    </th>
                    <th className="px-3 py-2 text-right font-medium">Pidió</th>
                    {conAprobado && (
                      <th className="px-3 py-2 text-right font-medium">
                        {aprobando ? "Aprobar" : "Aprobado"}
                      </th>
                    )}
                    {conDespachado && (
                      <th className="px-3 py-2 text-right font-medium">
                        {despachando ? "Despachar" : "Despachado"}
                      </th>
                    )}
                    <th className="px-3 py-2 font-medium">Justificación</th>
                  </tr>
                </thead>
                <tbody>
                  {pedido.lines.map((l) => {
                    const justificada =
                      l.exceedsMax ||
                      l.exceedsSuggested ||
                      l.belowMinimum ||
                      !!l.offSchedule;
                    const escrito = leer(cantidades[l.productRef]);
                    const cambiada =
                      aprobando && escrito !== null && escrito !== l.requested;
                    const aprobado = l.approved ?? l.requested;
                    const faltaDespachar =
                      l.dispatched !== null && l.dispatched < aprobado;
                    return (
                      <tr
                        key={l.productRef}
                        className={cn(
                          "border-t align-top",
                          justificada && "bg-[var(--warning,#b45309)]/8",
                        )}
                      >
                        <td className="px-3 py-2 font-medium">
                          {l.productName}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                          {cantidad(Math.max(0, l.onHand), l.unit)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-muted-foreground">
                          {cantidad(l.suggested, l.unit)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums">
                          {cantidad(l.requested, l.unit)}
                          {l.usual !== null && (
                            <span
                              className={cn(
                                "block text-xs font-normal",
                                l.usualAlert === "MUY_POR_DEBAJO"
                                  ? "text-destructive"
                                  : l.usualAlert === "MUY_POR_ENCIMA"
                                    ? "text-[var(--warning,#b45309)]"
                                    : "text-muted-foreground",
                              )}
                            >
                              {l.usualAlert === "MUY_POR_DEBAJO"
                                ? "muy por debajo · "
                                : l.usualAlert === "MUY_POR_ENCIMA"
                                  ? "muy por encima · "
                                  : ""}
                              suele {cantidad(l.usual, l.unit)}
                            </span>
                          )}
                        </td>
                        {conAprobado && (
                          <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                            {aprobando ? (
                              <span className="flex flex-col items-end gap-1">
                                <span className="flex items-center gap-1">
                                  <input
                                    aria-label={`Aprobar de ${l.productName}`}
                                    inputMode="decimal"
                                    value={cantidades[l.productRef] ?? ""}
                                    onChange={(e) =>
                                      setCantidades((c) => ({
                                        ...c,
                                        [l.productRef]: soloCantidad(e.target.value),
                                      }))
                                    }
                                    className={cn(
                                      "h-8 w-20 rounded-md border bg-background px-2 text-right text-sm tabular-nums",
                                      cambiada
                                        ? "border-[var(--warning,#b45309)]"
                                        : "border-border",
                                    )}
                                  />
                                  <Unidad unidad={l.unit} />
                                </span>
                                {cambiada && (
                                  <input
                                    aria-label={`Por qué cambias ${l.productName}`}
                                    placeholder="¿Por qué? (opcional)"
                                    maxLength={300}
                                    value={notasDeAjuste[l.productRef] ?? ""}
                                    onChange={(e) =>
                                      setNotasDeAjuste((n) => ({
                                        ...n,
                                        [l.productRef]: e.target.value,
                                      }))
                                    }
                                    className="h-7 w-40 rounded-md border border-border bg-background px-2 text-xs"
                                  />
                                )}
                              </span>
                            ) : (
                              <span
                                className={cn(
                                  l.approved !== null &&
                                    l.approved !== l.requested &&
                                    "font-semibold text-[var(--warning,#b45309)]",
                                )}
                                title={l.approvalNote ?? undefined}
                              >
                                {cantidad(aprobado, l.unit)}
                                {l.approvalNote && (
                                  <span className="block max-w-40 whitespace-normal text-xs font-normal text-muted-foreground">
                                    {l.approvalNote}
                                  </span>
                                )}
                              </span>
                            )}
                          </td>
                        )}
                        {conDespachado && (
                          <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                            {despachando ? (
                              <span className="inline-flex items-center gap-1">
                                <input
                                  aria-label={`Despachar de ${l.productName}`}
                                  inputMode="decimal"
                                  value={cantidades[l.productRef] ?? ""}
                                  onChange={(e) =>
                                    setCantidades((c) => ({
                                      ...c,
                                      [l.productRef]: soloCantidad(e.target.value),
                                    }))
                                  }
                                  className="h-8 w-20 rounded-md border border-border bg-background px-2 text-right text-sm tabular-nums"
                                />
                                <Unidad unidad={l.unit} />
                              </span>
                            ) : (
                              <span
                                className={cn(
                                  faltaDespachar &&
                                    "font-semibold text-destructive",
                                )}
                              >
                                {l.dispatched === null
                                  ? "—"
                                  : cantidad(l.dispatched, l.unit)}
                              </span>
                            )}
                          </td>
                        )}
                        <td className="px-3 py-2">
                          {justificada ? (
                            <span className="flex items-start gap-1.5 text-[var(--warning,#b45309)]">
                              <AlertTriangle
                                className="mt-0.5 size-3.5 shrink-0"
                                aria-hidden
                              />
                              <span>
                                <span className="block text-xs opacity-80">
                                  {l.offSchedule
                                    ? `Antes de su fecha: le toca el ${l.nextDelivery ? dia(l.nextDelivery) : "—"}. Para no enviarlo, aprueba 0.`
                                    : l.exceedsMax
                                    ? `Pasa del máximo (podía ${cantidad(l.maxAllowed ?? 0, l.unit)})`
                                    : l.belowMinimum
                                      ? `Queda bajo su mínimo (${cantidad(l.minimum ?? 0, l.unit)})`
                                      : `Muy por encima de lo sugerido (sin justificar, hasta ${cantidad(l.normalUntil ?? 0, l.unit)})`}
                                </span>
                                {l.justification}
                              </span>
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {invalidas.length > 0 && (
              <p className="text-sm text-destructive">
                Revisa la cantidad de: {invalidas.join(", ")}.
              </p>
            )}

            {aprobando && (
              <div className="space-y-3 border-t border-border pt-3">
                {modo === "devolver" ? (
                  <>
                    <textarea
                      aria-label="Motivo de la devolución"
                      value={nota}
                      onChange={(e) => setNota(e.target.value)}
                      rows={3}
                      maxLength={500}
                      placeholder="¿Qué tiene que corregir la sede?"
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => setModo(null)}
                        disabled={guardando}
                      >
                        Cancelar
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => decidir(false)}
                        loading={guardando}
                        disabled={!nota.trim()}
                      >
                        Devolver pedido
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => setModo("devolver")}
                      disabled={guardando}
                    >
                      Devolver
                    </Button>
                    <Button
                      onClick={() => decidir(true)}
                      loading={guardando}
                      disabled={invalidas.length > 0}
                    >
                      Aprobar pedido
                    </Button>
                  </div>
                )}
              </div>
            )}
            {admiteNumero(pedido.status) && puedeDespachar && !despachando && (
              <div className="space-y-2 border-t border-border pt-3">
                <p className="text-sm text-muted-foreground">
                  {pedido.transferNumber
                    ? "Si el traslado cambió de número en el POS, corrígelo aquí. Cuando bodega termine de alistar, márcalo alistado."
                    : "Crea el traslado en el POS (guardado, sin enviar) y escribe aquí su número."}
                </p>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <input
                    aria-label="Número del traslado del POS"
                    inputMode="numeric"
                    placeholder={pedido.transferNumber ?? "N.º del traslado"}
                    value={numero}
                    maxLength={24}
                    onChange={(e) => setNumero(soloNumeroDeTraslado(e.target.value))}
                    className="h-9 w-40 rounded-lg border border-border bg-background px-3 text-sm tabular-nums"
                  />
                  <input
                    aria-label="Nota del paso"
                    placeholder="Nota (opcional)"
                    value={notaDelPaso}
                    maxLength={500}
                    onChange={(e) => setNotaDelPaso(e.target.value)}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm sm:max-w-xs"
                  />
                  <Button
                    variant={pedido.transferNumber ? "secondary" : "primary"}
                    onClick={() => paso("TRASLADO_GUARDADO")}
                    loading={guardando}
                    disabled={!numeroValido || numeroValido === pedido.transferNumber}
                  >
                    {pedido.transferNumber ? "Corregir número" : "Guardar traslado"}
                  </Button>
                  {pedido.status === "TRASLADO_GUARDADO" && (
                    <Button onClick={() => paso("ALISTADO")} loading={guardando}>
                      Marcar alistado
                    </Button>
                  )}
                </div>
              </div>
            )}
            {pedido.status === "DESPACHADO" && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
                <input
                  aria-label="Nota del paso"
                  placeholder="Nota de lo recibido (opcional)"
                  value={notaDelPaso}
                  maxLength={500}
                  onChange={(e) => setNotaDelPaso(e.target.value)}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm sm:max-w-xs"
                />
                <Button onClick={() => paso("RECIBIDO")} loading={guardando}>
                  Marcar recibido
                </Button>
              </div>
            )}
            {porAlistar(pedido) && puedeDespachar && (
              <div className="space-y-3 border-t border-border pt-3">
                {despachando ? (
                  <>
                    <input
                      aria-label="Nota del despacho"
                      placeholder="Nota del despacho (opcional)"
                      value={nota}
                      maxLength={500}
                      onChange={(e) => setNota(e.target.value)}
                      className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => setModo(null)}
                        disabled={guardando}
                      >
                        Cancelar
                      </Button>
                      <Button
                        onClick={despachar}
                        loading={guardando}
                        disabled={invalidas.length > 0}
                      >
                        Guardar despacho
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-end">
                    <Button onClick={empezarDespacho}>
                      Registrar despacho
                    </Button>
                  </div>
                )}
              </div>
            )}
            {pedido.status === "ENVIADO" && !puedeDecidir && (
              <p className="text-xs text-muted-foreground">
                Solo quien administra el negocio aprueba o devuelve pedidos.
              </p>
            )}
            {(pedido.log?.length ?? 0) > 0 && (
              <section className="space-y-1 border-t border-border pt-3">
                <h3 className="text-sm font-medium">Bitácora</h3>
                <ol className="space-y-1 text-sm">
                  {pedido.log!.map((e, i) => (
                    <li key={`${e.status}-${e.at}-${i}`} className="flex flex-wrap gap-x-2">
                      <span className="font-medium">
                        {i > 0 && pedido.log![i - 1]?.status === e.status && e.transferNumber
                          ? "Número corregido"
                          : NOMBRE_DEL_ESTADO[e.status]}
                      </span>
                      {e.transferNumber && (
                        <span className="tabular-nums">N.º {e.transferNumber}</span>
                      )}
                      <span className="text-muted-foreground">
                        {e.byName ?? "—"} · {cuando(e.at)}
                      </span>
                      {e.note && <span className="text-foreground">— {e.note}</span>}
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
