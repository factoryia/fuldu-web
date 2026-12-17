"use client";

import { porAlistar, porDespachar as seDespacha, yaSalio } from "@/lib/traslado-del-pedido";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";

import {
  ACCIONES_DE_CONTROL,
  ACCIONES_DE_TRASLADO,
  type AccionesDeControl,
  type AccionesDeTraslado,
} from "@/lib/acciones-de-abastecimiento";
import {
  claveDeSalida,
  despachoDe,
  filasDeAlistamiento,
  presentacionDe,
  salidaDe,
} from "@/lib/alistamiento-de-bodega";
import { numeroCorto } from "@/lib/consolidado-como-excel";
import { numero } from "@/lib/minimos-y-maximos";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { SelectNative } from "@/components/ui/select-native";
import { Spinner } from "@/components/ui/spinner";
import type {
  ConsolidadoDelPedido,
  PedidoDeAbastecimiento,
  ResumenDelPedido,
} from "@/types";
import { CampoDeCantidad, Pastilla, fechaLarga } from "./comunes";
import { TrasladosDeBodega } from "./traslados-de-bodega";

const cuando = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

/** Las casillas de «listo» viven solo en este equipo: el servidor todavia no las guarda. */
function leerListos(clave: string): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(clave) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function guardarListos(clave: string, refs: string[]) {
  try {
    localStorage.setItem(clave, JSON.stringify(refs));
  } catch {
    // Sin almacenamiento (modo privado): las casillas duran lo que dure la pantalla.
  }
}

/**
 * Bodega: alistar y registrar el despacho (mockup 4, 12 nov 2026; UXA-14 a
 * UXA-17). Suma lo que compras aprobo para un dia de pedido, por insumo y por
 * sede, en la presentacion de bodega. La bodega marca lo que ya alisto,
 * escribe lo que de verdad sale donde no alcanza y registra el despacho: por
 * dentro es el despacho por pedido de siempre (ABA-12), una llamada por sede.
 * Despues vienen los documentos y el envio del traslado, por sede (TRA-01 a
 * TRA-06): {@link TrasladosDeBodega}.
 */
export function AlistamientoDeBodega({
  businessId,
  pedidos,
  puedeDespachar,
  acciones = ACCIONES_DE_CONTROL,
  traslados = ACCIONES_DE_TRASLADO,
  tirillaEn,
}: {
  businessId: string;
  pedidos: ResumenDelPedido[];
  /** DISPATCH_PEDIDOS_ABASTECIMIENTO. */
  puedeDespachar: boolean;
  acciones?: AccionesDeControl;
  /** El traslado al POS de cada pedido: numero, documentos y envio. */
  traslados?: AccionesDeTraslado;
  /** Donde se abre la tirilla; null = no hay (la demostracion). */
  tirillaEn?: ((pedidoId: string) => string) | null;
}) {
  const router = useRouter();
  /** Lo que la bodega trabaja: lo aprobado del ciclo, y lo ya despachado para consultarlo. */
  const deBodega = useMemo(
    () =>
      pedidos.filter(
        (p) =>
          !p.extraordinario &&
          (seDespacha(p.status) || yaSalio(p.status)),
      ),
    [pedidos],
  );
  const dias = useMemo(() => {
    const todos = [...new Set(deBodega.map((p) => p.orderDate))].sort().reverse();
    // Primero el dia mas reciente que todavia tiene algo por despachar.
    const pendiente = todos.find((d) =>
      deBodega.some((p) => p.orderDate === d && porAlistar(p)),
    );
    return { todos, inicial: pendiente ?? todos[0] ?? "" };
  }, [deBodega]);
  const [fecha, setFecha] = useState(dias.inicial);
  const delDia = useMemo(
    () =>
      deBodega
        .filter((p) => p.orderDate === fecha)
        .sort((a, b) => a.sedeName.localeCompare(b.sedeName)),
    [deBodega, fecha],
  );
  const porLeer = delDia.map((p) => p.id).join(",");

  const [detalles, setDetalles] = useState<
    Record<string, PedidoDeAbastecimiento>
  >({});
  const [maestro, setMaestro] = useState<ConsolidadoDelPedido | null>(null);
  const [bodega, setBodega] = useState<Record<string, number>>({});
  const [leidoPara, setLeidoPara] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [seccion, setSeccion] = useState<string | null>(null);
  /** Lo que la bodega escribio que sale, por pedido e insumo, en la presentacion de bodega. */
  const [escrito, setEscrito] = useState<Record<string, string>>({});
  const [editando, setEditando] = useState<Set<string>>(new Set());
  const claveDeListos = `mezzi:bodega:listo:${businessId}:${fecha}`;
  const [listos, setListos] = useState<{ clave: string; refs: string[] }>({
    clave: "",
    refs: [],
  });
  const [confirmando, setConfirmando] = useState(false);
  const [registrando, setRegistrando] = useState(false);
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
      // El consolidado solo trae del maestro la seccion y la presentacion: sin el, se alista en la unidad del POS.
      setMaestro(c.ok ? c.datos : null);
      const leidos: Record<string, PedidoDeAbastecimiento> = {};
      let fallo: string | null = null;
      for (const r of ps) {
        if (r.ok) leidos[r.datos.id] = r.datos;
        else fallo ??= r.message;
      }
      setDetalles((d) => ({ ...d, ...leidos }));
      setError(fallo);
      setListos({
        clave: `mezzi:bodega:listo:${businessId}:${fecha}`,
        refs: leerListos(`mezzi:bodega:listo:${businessId}:${fecha}`),
      });
    });
    return () => {
      vivo = false;
    };
  }, [businessId, fecha, porLeer, acciones]);

  if (dias.todos.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
        Todavía no hay pedidos aprobados. Cuando Compras apruebe un despacho,
        aquí aparece lo que hay que alistar.
      </p>
    );
  }

  const leyendo = leidoPara !== `${fecha}|${porLeer}`;
  const estadoDe = (p: ResumenDelPedido) => detalles[p.id]?.status ?? p.status;
  const leidosDelDia = delDia.flatMap((p) =>
    detalles[p.id] ? [detalles[p.id]!] : [],
  );
  const porDespachar = leidosDelDia.filter((p) => porAlistar(p));
  const despachado = !leyendo && porDespachar.length === 0;
  // Mientras haya algo por despachar se alista solo eso; despues se consulta lo que salio.
  const vistos = despachado ? leidosDelDia : porDespachar;
  const filas = filasDeAlistamiento(vistos, maestro);
  const secciones = [...new Set(filas.map((f) => f.seccion))];
  const seccionActual =
    seccion && secciones.includes(seccion) ? seccion : (secciones[0] ?? null);
  const filasVistas = filas.filter((f) => f.seccion === seccionActual);
  const marcados = new Set(listos.clave === claveDeListos ? listos.refs : []);
  const alistados = filas.filter((f) => marcados.has(f.productRef)).length;
  const faltan = filas.length - alistados;

  const aprobadoEl = leidosDelDia
    .map((p) => p.decidedAt)
    .filter((x): x is string => !!x)
    .sort()
    .at(-1);

  /** Lo que sale de una sede para un insumo: lo escrito, o lo aprobado (o el reparto si no alcanza). */
  function sale(clave: string, porDefecto: number): number | null {
    const t = escrito[clave];
    if (t === undefined) return porDefecto;
    const n = numero(t);
    return n === null || Number.isNaN(n) || n < 0 ? null : n;
  }
  const salidas = new Map(
    filas.map((f) => [f.productRef, salidaDe(f, bodega[f.productRef])]),
  );
  const invalidas = filas.filter((f) =>
    f.porSede.some(
      (x, k) =>
        sale(
          claveDeSalida(x.pedidoId, f.productRef),
          salidas.get(f.productRef)!.porSede[k] ?? 0,
        ) === null,
    ),
  );

  function marcar(ref: string, listo: boolean) {
    const refs = [...marcados].filter((r) => r !== ref);
    if (listo) refs.push(ref);
    setListos({ clave: claveDeListos, refs });
    guardarListos(claveDeListos, refs);
  }

  async function registrar() {
    setRegistrando(true);
    const porDefecto = new Map<string, number>();
    for (const f of filas)
      f.porSede.forEach((x, k) =>
        porDefecto.set(
          claveDeSalida(x.pedidoId, f.productRef),
          salidas.get(f.productRef)!.porSede[k] ?? 0,
        ),
      );
    const errores: Record<string, string> = {};
    let hechos = 0;
    // Un despacho por pedido, uno tras otro: si uno falla, los demas siguen y ese se reintenta.
    for (const p of porDespachar) {
      const r = await acciones.despacharPedido(
        businessId,
        p.id,
        despachoDe(p, filas, (clave) =>
          sale(clave, porDefecto.get(clave) ?? 0) ?? 0,
        ),
      );
      if (r.ok) {
        hechos++;
        setDetalles((d) => ({ ...d, [p.id]: r.datos }));
      } else errores[p.id] = r.message;
    }
    setFallos(errores);
    setRegistrando(false);
    setConfirmando(false);
    const fallaron = Object.keys(errores).length;
    if (hechos > 0)
      toast.success(
        hechos === 1
          ? "Despacho registrado para 1 sede."
          : `Despacho registrado para ${hechos} sedes.`,
      );
    if (fallaron > 0)
      toast.error(
        fallaron === 1
          ? "1 sede no se registró. Mira por qué y vuelve a intentar."
          : `${fallaron} sedes no se registraron. Mira por qué y vuelve a intentar.`,
      );
    router.refresh();
  }

  const sedes = vistos.map((p) => ({ id: p.id, nombre: p.sedeName }));
  const puedeRegistrar =
    puedeDespachar &&
    !leyendo &&
    !registrando &&
    porDespachar.length > 0 &&
    invalidas.length === 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {dias.todos.length > 1 ? (
              <SelectNative
                aria-label="Día de pedido"
                className="w-64"
                value={fecha}
                onChange={(e) => {
                  setFecha(e.target.value);
                  setSeccion(null);
                  setEscrito({});
                  setEditando(new Set());
                  setFallos({});
                  setConfirmando(false);
                }}
              >
                {dias.todos.map((d) => (
                  <option key={d} value={d}>
                    Pedido del {fechaLarga(d)}
                  </option>
                ))}
              </SelectNative>
            ) : (
              <span className="text-sm font-medium">
                Pedido del {fechaLarga(fecha)}
              </span>
            )}
            {leyendo && <Spinner className="size-4" />}
          </div>
          <p className="text-sm text-muted-foreground">
            {delDia.length === 1 ? "1 sede" : `${delDia.length} sedes`}
            {aprobadoEl ? ` · aprobado por Compras el ${cuando(aprobadoEl)}` : ""}
          </p>
        </div>
        <ol
          aria-label="Pasos de la bodega"
          className="flex flex-wrap gap-2 text-xs sm:text-sm"
        >
          <Paso actual={!despachado}>1 · Alistar</Paso>
          <Paso listo={despachado}>
            {despachado ? "2 · Despacho registrado" : "2 · Registrar despacho"}
          </Paso>
          <Paso actual={despachado}>3 · Documentos y envío</Paso>
        </ol>
      </div>

      {error && <Alert variant="error">{error}</Alert>}
      {Object.keys(fallos).length > 0 && (
        <Alert variant="error">
          <ul>
            {delDia
              .filter((p) => fallos[p.id] && porAlistar(detalles[p.id] ?? p))
              .map((p) => (
                <li key={p.id}>
                  {p.sedeName} no se registró: {fallos[p.id]}
                </li>
              ))}
          </ul>
        </Alert>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
            <div className="min-w-56 flex-1 space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium">
                  Alistados {alistados} de {filas.length} insumos
                </span>
                <span className="text-muted-foreground">
                  {faltan === 0 ? "Completo" : `Faltan ${faltan}`}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Avance del alistamiento"
                aria-valuemin={0}
                aria-valuemax={filas.length}
                aria-valuenow={alistados}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-[var(--success)] transition-[width]"
                  style={{
                    width: `${filas.length ? (alistados / filas.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
            {secciones.length > 1 && (
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Sección de la bodega"
              >
                {secciones.map((s) => (
                  <Pastilla
                    key={s}
                    activa={s === seccionActual}
                    onClick={() => setSeccion(s)}
                  >
                    {s}
                  </Pastilla>
                ))}
              </div>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">
                    Insumo y presentación
                  </th>
                  {sedes.map((s) => (
                    <th key={s.id} className="px-3 py-2.5 text-right font-medium">
                      {s.nombre}
                    </th>
                  ))}
                  <th className="px-3 py-2.5 text-right font-medium">Total</th>
                  <th className="px-4 py-2.5 text-center font-medium">Listo</th>
                </tr>
              </thead>
              <tbody>
                {filasVistas.length === 0 && (
                  <tr>
                    <td
                      colSpan={3 + sedes.length}
                      className="px-4 py-8 text-center text-muted-foreground"
                    >
                      {leyendo ? "Leyendo lo aprobado…" : "No hay nada por alistar."}
                    </td>
                  </tr>
                )}
                {filasVistas.map((f) => {
                  const s = salidas.get(f.productRef)!;
                  const porPedido = new Map(
                    f.porSede.map((x, k) => [x.pedidoId, k]),
                  );
                  const seEdita =
                    !despachado &&
                    puedeDespachar &&
                    (s.falta || editando.has(f.productRef));
                  const valores = f.porSede.map((x, k) =>
                    despachado
                      ? salioDe(
                          detalles[x.pedidoId],
                          f.productRef,
                          f.enPresentacion ? null : f.factor,
                        )
                      : sale(
                          claveDeSalida(x.pedidoId, f.productRef),
                          s.porSede[k] ?? 0,
                        ),
                  );
                  const total = valores.reduce<number>((t, v) => t + (v ?? 0), 0);
                  return (
                    <tr
                      key={f.productRef}
                      className={cn(
                        "border-t border-border",
                        s.falta && !despachado && "bg-destructive/5",
                      )}
                    >
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-2 font-medium">
                          {f.productName}
                          {!despachado && puedeDespachar && !s.falta && (
                            <button
                              type="button"
                              aria-label={`Cambiar lo que sale de ${f.productName}`}
                              aria-pressed={editando.has(f.productRef)}
                              onClick={() =>
                                setEditando((e) => {
                                  const n = new Set(e);
                                  if (n.has(f.productRef)) n.delete(f.productRef);
                                  else n.add(f.productRef);
                                  return n;
                                })
                              }
                              className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                              <Pencil className="size-3.5" aria-hidden />
                            </button>
                          )}
                        </span>
                        {s.falta && !despachado ? (
                          <span className="block text-xs text-destructive">
                            Pedidos {numeroCorto(s.pedido)} · hay{" "}
                            {numeroCorto(s.hay ?? 0)}. Escribe lo que sale.
                          </span>
                        ) : (
                          <span className="block text-xs text-muted-foreground">
                            {presentacionDe(f)}
                          </span>
                        )}
                      </td>
                      {sedes.map((sede) => {
                        const k = porPedido.get(sede.id);
                        if (k === undefined)
                          return (
                            <td
                              key={sede.id}
                              className="px-3 py-2.5 text-right text-muted-foreground"
                            >
                              —
                            </td>
                          );
                        const clave = claveDeSalida(sede.id, f.productRef);
                        return (
                          <td
                            key={sede.id}
                            className="px-3 py-2.5 text-right tabular-nums"
                          >
                            {seEdita ? (
                              <CampoDeCantidad
                                aria-label={`Sale de ${f.productName} para ${sede.nombre}`}
                                className="w-16"
                                alerta={valores[k] === null}
                                value={
                                  escrito[clave] ??
                                  numeroCorto(s.porSede[k] ?? 0)
                                }
                                onCambio={(v) =>
                                  setEscrito((e) => ({ ...e, [clave]: v }))
                                }
                              />
                            ) : (
                              numeroCorto(valores[k] ?? 0)
                            )}
                          </td>
                        );
                      })}
                      <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold tabular-nums">
                        {numeroCorto(Math.round(total * 100) / 100)}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Checkbox
                          aria-label={`${f.productName} listo`}
                          checked={marcados.has(f.productRef)}
                          onChange={(e) => marcar(f.productRef, e.target.checked)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
            <div className="min-w-0 flex-1 basis-64 text-sm" aria-live="polite">
              {despachado ? (
                <p className="font-medium text-[var(--success)]">
                  Despacho registrado. Lo que se ve es lo que salió para cada
                  sede.
                </p>
              ) : invalidas.length > 0 ? (
                <p className="font-medium text-destructive">
                  Revisa la cantidad de:{" "}
                  {invalidas.map((f) => f.productName).join(", ")}.
                </p>
              ) : !puedeDespachar ? (
                <p className="font-medium">
                  Solo quien tiene permiso de despachar registra el despacho.
                </p>
              ) : confirmando ? (
                <p className="font-medium">
                  {faltan > 0
                    ? `Faltan ${faltan} insumos por marcar. `
                    : ""}
                  Se registra lo que sale para{" "}
                  {porDespachar.length === 1
                    ? "1 sede"
                    : `${porDespachar.length} sedes`}{" "}
                  y no se puede cambiar después.
                </p>
              ) : null}
              <p className="text-muted-foreground">
                Las cantidades se guardan al registrar el despacho. Las casillas
                de «listo» se guardan solo en este equipo.
              </p>
            </div>
            {!despachado &&
              (confirmando ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="lg"
                    disabled={registrando}
                    onClick={() => setConfirmando(false)}
                  >
                    Cancelar
                  </Button>
                  <Button
                    size="lg"
                    disabled={!puedeRegistrar}
                    loading={registrando}
                    onClick={() => void registrar()}
                  >
                    Sí, registrar
                  </Button>
                </div>
              ) : (
                <Button
                  size="lg"
                  disabled={!puedeRegistrar}
                  onClick={() => setConfirmando(true)}
                >
                  Registrar despacho
                </Button>
              ))}
          </div>
        </div>

        <TrasladosDeBodega
          businessId={businessId}
          pedidos={leidosDelDia}
          maestro={maestro}
          puedeDespachar={puedeDespachar}
          acciones={traslados}
          tirillaEn={tirillaEn}
        />
      </div>
    </div>
  );
}

/** Lo que de verdad salio de un pedido ya despachado, en la presentacion de bodega. */
function salioDe(
  pedido: PedidoDeAbastecimiento | undefined,
  productRef: string,
  factor: number | null,
): number {
  const l = pedido?.lines.find((x) => x.productRef === productRef);
  const salio = l?.dispatched ?? l?.approved ?? l?.requested ?? 0;
  return factor ? Math.round((salio / factor) * 100) / 100 : salio;
}

function Paso({
  actual = false,
  listo = false,
  children,
}: {
  actual?: boolean;
  listo?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li
      aria-current={actual ? "step" : undefined}
      className={cn(
        "flex h-9 items-center rounded-lg px-3 font-medium",
        actual
          ? "bg-foreground text-background"
          : listo
            ? "bg-[var(--success)]/12 text-[var(--success)]"
            : "bg-muted text-muted-foreground",
      )}
    >
      {children}
    </li>
  );
}
