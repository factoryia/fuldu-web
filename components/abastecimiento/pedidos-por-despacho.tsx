"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";

import type { AccionesDeControl } from "@/lib/acciones-de-abastecimiento";
import {
  ajustesDe,
  alertasDe,
  claveDe,
  consolidadoDelDespacho,
  detalleDeLaAlerta,
  repartoDe,
  textoDelReparto,
  tituloDeLaAlerta,
  type AlertaPorDecidir,
  type Decisiones,
  type Reparto,
} from "@/lib/aprobacion-por-despacho";
import { numeroCorto } from "@/lib/consolidado-como-excel";
import { numero } from "@/lib/minimos-y-maximos";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { SelectNative } from "@/components/ui/select-native";
import { Spinner } from "@/components/ui/spinner";
import type {
  ConsolidadoDelPedido,
  PedidoDeAbastecimiento,
  ResumenDelPedido,
} from "@/types";
import {
  CampoDeCantidad,
  ESTADO_DEL_PEDIDO,
  Pastilla,
  fechaLarga,
} from "./comunes";
import { descargarConsolidado } from "./consolidado-para-bodega";

const NOTA_DEL_REPARTO = "Reparto: la bodega no alcanza para todas las sedes";

/**
 * Compras aprueba por despacho (mockup 3, 12 nov 2026; UXA-10 a UXA-13):
 * elige las sedes que salen juntas, decide lo que se salio de lo normal y ve
 * el consolidado contra la bodega antes de aprobar todo de una vez. Por
 * dentro sigue siendo una decision por pedido, la de siempre: una llamada por
 * sede, con las cantidades que cambian. Devolver un pedido y los refuerzos
 * siguen en «Todos los pedidos».
 */
export function PedidosPorDespacho({
  businessId,
  pedidos,
  puedeDecidir,
  acciones,
  alVerTodos,
  alIrABodega,
}: {
  businessId: string;
  pedidos: ResumenDelPedido[];
  puedeDecidir: boolean;
  acciones: AccionesDeControl;
  alVerTodos: () => void;
  /** En la demostracion la bodega es otra pestana; sin pasarlo, es la pantalla /bodega. */
  alIrABodega?: () => void;
}) {
  const router = useRouter();
  const delCiclo = useMemo(
    () => pedidos.filter((p) => !p.extraordinario),
    [pedidos],
  );
  const dias = useMemo(
    () => [...new Set(delCiclo.map((p) => p.orderDate))].sort().reverse(),
    [delCiclo],
  );
  const [fecha, setFecha] = useState(dias[0] ?? "");
  const delDia = useMemo(
    () =>
      delCiclo
        .filter((p) => p.orderDate === fecha)
        .sort((a, b) => a.sedeName.localeCompare(b.sedeName)),
    [delCiclo, fecha],
  );
  const porLeer = delDia
    .filter((p) => p.status !== "DEVUELTO")
    .map((p) => p.id)
    .join(",");

  const [detalles, setDetalles] = useState<
    Record<string, PedidoDeAbastecimiento>
  >({});
  const [consolidado, setConsolidado] = useState<ConsolidadoDelPedido | null>(
    null,
  );
  const [bodega, setBodega] = useState<Record<string, number>>({});
  const [leidoPara, setLeidoPara] = useState("");
  const [error, setError] = useState<string | null>(null);
  /** Los pedidos que compras saco de este despacho. */
  const [fuera, setFuera] = useState<Set<string>>(new Set());
  const [decisiones, setDecisiones] = useState<Decisiones>({});
  const [decididas, setDecididas] = useState<Set<string>>(new Set());
  const [otra, setOtra] = useState<{ clave: string; texto: string } | null>(
    null,
  );
  const [ver, setVer] = useState<"falta" | "todo" | null>(null);
  const [aprobando, setAprobando] = useState(false);
  const [fallos, setFallos] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!fecha) return;
    let vivo = true;
    const ids = porLeer ? porLeer.split(",") : [];
    void Promise.all([
      acciones.consolidado(businessId, fecha),
      acciones.stockDeBodega(businessId),
      Promise.all(ids.map((id) => acciones.verPedido(businessId, id))),
    ]).then(([c, b, ps]) => {
      if (!vivo) return;
      setLeidoPara(`${fecha}|${porLeer}`);
      setBodega(b);
      setConsolidado(c.ok ? c.datos : null);
      const leidos: Record<string, PedidoDeAbastecimiento> = {};
      let fallo: string | null = c.ok ? null : c.message;
      for (const r of ps) {
        if (r.ok) leidos[r.datos.id] = r.datos;
        else fallo ??= r.message;
      }
      setDetalles((d) => ({ ...d, ...leidos }));
      setError(fallo);
    });
    return () => {
      vivo = false;
    };
  }, [businessId, fecha, porLeer, acciones]);

  const leyendo = leidoPara !== `${fecha}|${porLeer}`;
  const estadoDe = (p: ResumenDelPedido) => detalles[p.id]?.status ?? p.status;
  const elegidos = delDia.filter(
    (p) => estadoDe(p) !== "DEVUELTO" && !fuera.has(p.id),
  );
  const porAprobar = elegidos.filter(
    (p) => estadoDe(p) === "ENVIADO" && detalles[p.id],
  );
  const alertas = porAprobar.flatMap((p) => alertasDe(detalles[p.id]!));
  const pendientes = alertas.filter((a) => !decididas.has(a.clave));
  const alertasDelPedido = (id: string) =>
    detalles[id] ? alertasDe(detalles[id]).length : 0;

  const sedesElegidas = new Set(elegidos.map((p) => p.sede));
  const sedesVistas = (consolidado?.sedes ?? []).filter((s) =>
    sedesElegidas.has(s.sede),
  );
  const insumos = consolidado
    ? consolidadoDelDespacho(consolidado, sedesElegidas, decisiones)
    : [];
  const conBodega = Object.keys(bodega).length > 0;
  const faltaDe = (i: (typeof insumos)[number]) => {
    const hay = bodega[i.productRef];
    return hay === undefined ? 0 : Math.max(0, i.total - Math.max(0, hay));
  };
  const hayFaltantes = conBodega && insumos.some((i) => faltaDe(i) > 0);
  const vista = ver ?? (hayFaltantes ? "falta" : "todo");
  const filas =
    vista === "falta" ? insumos.filter((i) => faltaDe(i) > 0) : insumos;
  const ajustables = new Map(porAprobar.map((p) => [p.sede, p.id]));
  const repartos = insumos.flatMap((i) => {
    const r = repartoDe(i, bodega[i.productRef], ajustables);
    return r ? [r] : [];
  });

  const refuerzos = pedidos.filter(
    (p) => p.extraordinario && p.status === "ENVIADO",
  ).length;

  function decidir(a: AlertaPorDecidir, cantidad: number) {
    setDecisiones((d) => {
      const n = { ...d };
      if (cantidad === a.requested) delete n[a.clave];
      else n[a.clave] = { cantidad };
      return n;
    });
    setDecididas((s) => new Set(s).add(a.clave));
    setOtra(null);
  }

  function aplicar(repartos: Reparto[]) {
    setDecisiones((d) => {
      const n = { ...d };
      for (const r of repartos)
        for (const p of r.partes)
          n[claveDe(p.pedidoId, r.productRef)] = {
            cantidad: p.cantidad,
            nota: NOTA_DEL_REPARTO,
          };
      return n;
    });
    // Repartir tambien es decidir: si esa linea tenia una alerta, queda resuelta.
    setDecididas((s) => {
      const n = new Set(s);
      for (const r of repartos)
        for (const p of r.partes) n.add(claveDe(p.pedidoId, r.productRef));
      return n;
    });
  }

  async function aprobar() {
    setAprobando(true);
    const errores: Record<string, string> = {};
    let aprobados = 0;
    // Una decision por pedido, una tras otra: si una falla, las demas siguen y esa se reintenta.
    for (const p of porAprobar) {
      const r = await acciones.decidirPedido(
        businessId,
        p.id,
        true,
        undefined,
        ajustesDe(detalles[p.id]!, decisiones),
      );
      if (r.ok) {
        aprobados++;
        setDetalles((d) => ({ ...d, [p.id]: r.datos }));
      } else errores[p.id] = r.message;
    }
    setFallos(errores);
    setAprobando(false);
    const fallaron = Object.keys(errores).length;
    if (aprobados > 0)
      toast.success(
        aprobados === 1
          ? "1 sede aprobada: ya pasó a bodega."
          : `${aprobados} sedes aprobadas: ya pasaron a bodega.`,
      );
    if (fallaron > 0)
      toast.error(
        fallaron === 1
          ? "1 sede no se aprobó. Mira por qué y vuelve a intentar."
          : `${fallaron} sedes no se aprobaron. Mira por qué y vuelve a intentar.`,
      );
    router.refresh();
  }

  if (dias.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
        No hay pedidos de la semana. Los refuerzos urgentes están en{" "}
        <button type="button" className="underline" onClick={alVerTodos}>
          Todos los pedidos
        </button>
        .
      </p>
    );
  }

  const puedeAprobar =
    puedeDecidir &&
    !leyendo &&
    !aprobando &&
    porAprobar.length > 0 &&
    pendientes.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {dias.length > 1 ? (
          <SelectNative
            aria-label="Día de pedido"
            className="w-64"
            value={fecha}
            onChange={(e) => {
              setFecha(e.target.value);
              setFuera(new Set());
              setVer(null);
              setFallos({});
            }}
          >
            {dias.map((d) => (
              <option key={d} value={d}>
                Pedido del {fechaLarga(d)}
              </option>
            ))}
          </SelectNative>
        ) : (
          <span className="text-sm font-medium">
            Pedido del {fechaLarga(fecha)}.
          </span>
        )}
        <span className="text-sm text-muted-foreground">
          Elige las sedes que salen juntas.
        </span>
        {leyendo && <Spinner className="size-4" />}
      </div>

      {refuerzos > 0 && (
        <Alert variant="warning">
          {refuerzos === 1
            ? "1 refuerzo urgente espera tu decisión. "
            : `${refuerzos} refuerzos urgentes esperan tu decisión. `}
          <button type="button" className="underline" onClick={alVerTodos}>
            Verlos en Todos los pedidos
          </button>
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      <section aria-labelledby="sedes-del-despacho" className="space-y-3">
        <h2 id="sedes-del-despacho" className="text-base font-medium">
          Sedes de este despacho
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {delDia.map((p) => {
            const estado = estadoDe(p);
            const devuelto = estado === "DEVUELTO";
            const elegida = !devuelto && !fuera.has(p.id);
            const cuantas = alertasDelPedido(p.id);
            return (
              <li key={p.id}>
                <label
                  className={cn(
                    "flex h-full cursor-pointer gap-3 rounded-xl border bg-card p-4",
                    elegida ? "border-foreground" : "border-border",
                    devuelto && "cursor-default opacity-70",
                  )}
                >
                  <Checkbox
                    className="mt-0.5"
                    checked={elegida}
                    disabled={devuelto || aprobando}
                    onChange={(e) =>
                      setFuera((s) => {
                        const n = new Set(s);
                        if (e.target.checked) n.delete(p.id);
                        else n.add(p.id);
                        return n;
                      })
                    }
                  />
                  <span className="min-w-0 space-y-1.5">
                    <span className="block truncate text-sm font-medium">
                      {p.sedeName}
                    </span>
                    <span className="block text-sm text-muted-foreground">
                      {devuelto
                        ? "Devuelto a la sede: no entra al despacho"
                        : `${p.lines} insumos · confirmó ${p.createdByName ?? "—"}`}
                    </span>
                    {estado === "ENVIADO" ? (
                      detalles[p.id] && (
                        <Badge variant={cuantas > 0 ? "warning" : "success"}>
                          {cuantas === 0
                            ? "Sin alertas"
                            : cuantas === 1
                              ? "1 alerta"
                              : `${cuantas} alertas`}
                        </Badge>
                      )
                    ) : (
                      <Badge variant={ESTADO_DEL_PEDIDO[estado].variante}>
                        {ESTADO_DEL_PEDIDO[estado].texto}
                      </Badge>
                    )}
                    {fallos[p.id] && estado === "ENVIADO" && (
                      <span
                        role="alert"
                        className="block text-sm text-destructive"
                      >
                        No se aprobó: {fallos[p.id]}
                      </span>
                    )}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      {alertas.length > 0 && (
        <section aria-labelledby="alertas-por-decidir" className="space-y-3">
          <h2 id="alertas-por-decidir" className="text-base font-medium">
            {pendientes.length === 0
              ? "Alertas decididas"
              : pendientes.length === 1
                ? "1 alerta por decidir"
                : `${pendientes.length} alertas por decidir`}
          </h2>
          <ul className="space-y-2">
            {alertas.map((a) => (
              <AlertaDeCompras
                key={a.clave}
                alerta={a}
                decidida={decididas.has(a.clave)}
                aprobado={decisiones[a.clave]?.cantidad ?? a.requested}
                otra={otra?.clave === a.clave ? otra.texto : null}
                bloqueada={!puedeDecidir || aprobando}
                alDecidir={(c) => decidir(a, c)}
                alEscribirOtra={(texto) =>
                  setOtra(texto === null ? null : { clave: a.clave, texto })
                }
                alCambiar={() =>
                  setDecididas((s) => {
                    const n = new Set(s);
                    n.delete(a.clave);
                    return n;
                  })
                }
              />
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="consolidado-del-despacho" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="consolidado-del-despacho" className="text-base font-medium">
            Consolidado de las sedes elegidas
          </h2>
          {conBodega && (
            <div className="flex gap-2" role="group" aria-label="Qué insumos ver">
              <Pastilla
                activa={vista === "falta"}
                onClick={() => setVer("falta")}
              >
                Solo lo que falta en bodega
              </Pastilla>
              <Pastilla activa={vista === "todo"} onClick={() => setVer("todo")}>
                Todo
              </Pastilla>
            </div>
          )}
        </div>
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Insumo</th>
                  {sedesVistas.map((s) => (
                    <th key={s.sede} className="px-3 py-2.5 text-right font-medium">
                      {s.sedeName}
                    </th>
                  ))}
                  <th className="px-3 py-2.5 text-right font-medium">Total</th>
                  {conBodega && (
                    <>
                      <th className="px-3 py-2.5 text-right font-medium">
                        En bodega
                      </th>
                      <th className="px-4 py-2.5 text-right font-medium">
                        Resultado
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {filas.length === 0 && (
                  <tr>
                    <td
                      colSpan={2 + sedesVistas.length + (conBodega ? 2 : 0)}
                      className="px-4 py-8 text-center text-muted-foreground"
                    >
                      {leyendo
                        ? "Sumando los pedidos…"
                        : sedesVistas.length === 0
                          ? "Elige al menos una sede."
                          : vista === "falta"
                            ? "La bodega alcanza para todo lo que piden estas sedes."
                            : "Estas sedes no piden ningún insumo."}
                    </td>
                  </tr>
                )}
                {filas.map((i) => {
                  const hay = bodega[i.productRef];
                  const falta = faltaDe(i);
                  const porSede = new Map(i.porSede.map((x) => [x.sede, x]));
                  return (
                    <tr
                      key={i.productRef}
                      className={cn(
                        "border-t border-border",
                        falta > 0 && "bg-destructive/5",
                      )}
                    >
                      <td className="px-4 py-2.5">
                        <span className="block font-medium">{i.productName}</span>
                        {i.unit && (
                          <span className="block text-xs text-muted-foreground">
                            {i.unit}
                          </span>
                        )}
                      </td>
                      {sedesVistas.map((s) => {
                        const x = porSede.get(s.sede);
                        const cambiada =
                          !!decisiones[claveDe(s.pedidoId, i.productRef)];
                        return (
                          <td
                            key={s.sede}
                            className={cn(
                              "px-3 py-2.5 text-right tabular-nums",
                              !x && "text-muted-foreground",
                              (x?.pasaElMaximo || cambiada) &&
                                "font-semibold text-[var(--warning)]",
                            )}
                            title={
                              cambiada
                                ? "Cantidad que compras va a aprobar"
                                : x?.pasaElMaximo
                                  ? "Pidió más de lo normal y lo justificó"
                                  : undefined
                            }
                          >
                            {x ? numeroCorto(x.requested) : "—"}
                          </td>
                        );
                      })}
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                        {numeroCorto(i.total)}
                      </td>
                      {conBodega && (
                        <>
                          <td className="px-3 py-2.5 text-right tabular-nums">
                            {hay === undefined
                              ? "—"
                              : numeroCorto(Math.max(0, hay))}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            {hay === undefined ? (
                              <span className="text-muted-foreground">—</span>
                            ) : falta > 0 ? (
                              <Badge variant="danger">
                                Faltan {numeroCorto(Math.round(falta * 100) / 100)}
                              </Badge>
                            ) : (
                              <Badge variant="success">Alcanza</Badge>
                            )}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {repartos.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
              <ul className="space-y-1 text-sm text-muted-foreground">
                {repartos.map((r) => (
                  <li key={r.productRef}>
                    {r.productName}: reparto sugerido, {textoDelReparto(r)}.
                  </li>
                ))}
              </ul>
              {puedeDecidir && (
                <Button
                  variant="outline"
                  disabled={aprobando}
                  onClick={() => aplicar(repartos)}
                >
                  Aplicar reparto
                </Button>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div className="min-w-0 text-sm" aria-live="polite">
          <p
            className={cn(
              "font-medium",
              pendientes.length > 0 && "text-[var(--warning)]",
            )}
          >
            {!puedeDecidir
              ? "Solo quien administra el negocio aprueba los pedidos."
              : pendientes.length > 0
                ? pendientes.length === 1
                  ? "Decide la alerta para poder aprobar."
                  : `Decide las ${pendientes.length} alertas para poder aprobar.`
                : porAprobar.length === 0
                  ? leyendo
                    ? "Leyendo los pedidos…"
                    : "No hay sedes por aprobar en este despacho."
                  : porAprobar.length === 1
                    ? "Se aprueba 1 sede."
                    : `Se aprueban ${porAprobar.length} sedes.`}
          </p>
          <p className="text-muted-foreground">
            Al aprobar, bodega recibe el alistamiento.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="lg"
            disabled={insumos.length === 0}
            onClick={() => descargarConsolidado(sedesVistas, insumos, fecha)}
          >
            <Download aria-hidden /> Descargar
          </Button>
          <Button
            size="lg"
            disabled={!puedeAprobar}
            loading={aprobando}
            onClick={() => void aprobar()}
          >
            Aprobar y pasar a bodega
          </Button>
          {alIrABodega ? (
            <button
              type="button"
              onClick={alIrABodega}
              className="px-1 text-sm font-medium underline underline-offset-4"
            >
              Ver pantalla de bodega
            </button>
          ) : (
            <Link
              href="/bodega"
              className="px-1 text-sm font-medium underline underline-offset-4"
            >
              Ver pantalla de bodega
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function AlertaDeCompras({
  alerta: a,
  decidida,
  aprobado,
  otra,
  bloqueada,
  alDecidir,
  alEscribirOtra,
  alCambiar,
}: {
  alerta: AlertaPorDecidir;
  decidida: boolean;
  /** Lo que queda aprobado de esta linea con lo decidido hasta ahora. */
  aprobado: number;
  /** El texto de «Otra cantidad» mientras se escribe; null si no esta abierto. */
  otra: string | null;
  bloqueada: boolean;
  alDecidir: (cantidad: number) => void;
  alEscribirOtra: (texto: string | null) => void;
  alCambiar: () => void;
}) {
  const escrita = otra === null ? null : numero(otra);
  const valida = escrita !== null && !Number.isNaN(escrita) && escrita >= 0;
  return (
    <li
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4",
        decidida && "bg-muted/40",
      )}
    >
      <div className="min-w-0 flex-1 basis-72">
        <p className="text-sm font-medium">{tituloDeLaAlerta(a)}</p>
        <p className="text-sm text-muted-foreground">{detalleDeLaAlerta(a)}</p>
      </div>
      {decidida ? (
        <div className="flex items-center gap-3 text-sm">
          <span className="font-medium">
            {a.motivo === "fuera-de-fecha"
              ? aprobado > 0
                ? `Se envía: ${numeroCorto(aprobado)}`
                : "No se envía"
              : aprobado === a.requested
                ? `Aceptado: ${numeroCorto(aprobado)}`
                : `Queda en ${numeroCorto(aprobado)}`}
          </span>
          {!bloqueada && (
            <button
              type="button"
              className="underline underline-offset-4"
              aria-label={`Cambiar la decisión de ${a.productName} en ${a.sedeName}`}
              onClick={alCambiar}
            >
              Cambiar
            </button>
          )}
        </div>
      ) : otra !== null ? (
        <div className="flex flex-wrap items-center gap-2">
          <CampoDeCantidad
            autoFocus
            aria-label={`Otra cantidad de ${a.productName} para ${a.sedeName}`}
            value={otra}
            onCambio={alEscribirOtra}
          />
          <Button disabled={!valida} onClick={() => alDecidir(escrita!)}>
            Guardar
          </Button>
          <Button variant="outline" onClick={() => alEscribirOtra(null)}>
            Cancelar
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={bloqueada} onClick={() => alDecidir(a.requested)}>
            {a.motivo === "fuera-de-fecha" ? "Enviar" : "Aceptar"}{" "}
            {numeroCorto(a.requested)}
          </Button>
          {a.alternativa !== null && (
            <Button
              variant="outline"
              disabled={bloqueada}
              onClick={() => alDecidir(a.alternativa!)}
            >
              {a.motivo === "fuera-de-fecha"
                ? "No enviar"
                : `Dejar en ${numeroCorto(a.alternativa)}`}
            </Button>
          )}
          {a.motivo !== "fuera-de-fecha" && (
            <Button
              variant="outline"
              disabled={bloqueada}
              onClick={() => alEscribirOtra("")}
            >
              Otra cantidad
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
