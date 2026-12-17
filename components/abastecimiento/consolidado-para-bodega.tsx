"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Download } from "lucide-react";

import type { AccionesDeControl } from "@/lib/acciones-de-abastecimiento";
import { aCsv, columnas, columnasDelTotal, numeroCorto, porSeccion, type Columnas } from "@/lib/consolidado-como-excel";
import { cantidad } from "@/lib/inventario";
import { repartir } from "@/lib/pedido-de-abastecimiento";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SelectNative } from "@/components/ui/select-native";
import { Spinner } from "@/components/ui/spinner";
import type { ConsolidadoDelPedido, ResumenDelPedido } from "@/types";
import { ESTADO_DEL_PEDIDO as ESTADO, fechaLarga as dia } from "./comunes";

/**
 * Lo que piden todas las sedes para un domingo, sumado por insumo, contra lo
 * que hay en la bodega: de aqui sale cuanto despachar y a quien (Camilo, daily
 * del 23 de octubre de 2026). De cada sede cuenta lo despachado, lo aprobado o
 * lo pedido; lo devuelto no.
 */
export function ConsolidadoParaBodega({
  businessId,
  pedidos,
  acciones,
}: {
  businessId: string;
  pedidos: ResumenDelPedido[];
  acciones: AccionesDeControl;
}) {
  const dias = useMemo(
    () =>
      [
        ...new Set(
          pedidos
            .filter((p) => p.status !== "DEVUELTO")
            .map((p) => p.orderDate),
        ),
      ]
        .sort()
        .reverse(),
    [pedidos],
  );
  const [fecha, setFecha] = useState(dias[0] ?? "");
  const [consolidado, setConsolidado] = useState<ConsolidadoDelPedido | null>(
    null,
  );
  const [bodega, setBodega] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [cargadoPara, setCargadoPara] = useState("");
  /** Las sedes elegidas; null = todas. */
  const [seleccion, setSeleccion] = useState<string[] | null>(null);

  useEffect(() => {
    if (!fecha) return;
    let vivo = true;
    void Promise.all([
      acciones.consolidado(businessId, fecha),
      acciones.stockDeBodega(businessId),
    ]).then(([c, b]) => {
      if (!vivo) return;
      setCargadoPara(fecha);
      if (c.ok) {
        setConsolidado(c.datos);
        setBodega(b);
        setError(null);
      } else {
        setConsolidado(null);
        setError(c.message);
      }
    });
    return () => {
      vivo = false;
    };
  }, [businessId, fecha, acciones]);

  if (dias.length === 0) {
    return (
      <p className="rounded-xl border border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
        Cuando las sedes envíen sus pedidos, aquí se suman por insumo para que
        la bodega vea cuánto despachar.
      </p>
    );
  }

  const conBodega = Object.keys(bodega).length > 0;
  // C-07 / N-02: compras elige las sedes de una ruta y ve una columna por sede.
  const todas = consolidado?.sedes.map((x) => x.sede) ?? [];
  const elegidas = new Set(seleccion ?? todas);
  const sedesVistas = (consolidado?.sedes ?? []).filter((x) => elegidas.has(x.sede));
  const insumos = (consolidado?.insumos ?? [])
    .map((i) => {
      const porSede = i.porSede.filter((x) => elegidas.has(x.sede));
      return { ...i, porSede, total: porSede.reduce((t, x) => t + x.requested, 0) };
    })
    .filter((i) => i.total > 0);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SelectNative
          aria-label="Día de pedido"
          className="w-64"
          value={fecha}
          onChange={(e) => {
            setFecha(e.target.value);
            setSeleccion(null);
          }}
        >
          {dias.map((d) => (
            <option key={d} value={d}>
              Pedido del {dia(d)}
            </option>
          ))}
        </SelectNative>
        {cargadoPara !== fecha && <Spinner className="size-4" />}
      </div>

      {consolidado && consolidado.sedes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sedes del consolidado">
          <span className="text-xs text-muted-foreground">Sedes:</span>
          {consolidado.sedes.map((x) => {
            const activa = elegidas.has(x.sede);
            return (
              <label
                key={x.sede}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs",
                  activa ? "border-foreground" : "border-border text-muted-foreground",
                )}
              >
                <input
                  type="checkbox"
                  checked={activa}
                  onChange={(e) => {
                    const n = new Set(elegidas);
                    if (e.target.checked) n.add(x.sede);
                    else n.delete(x.sede);
                    setSeleccion([...n]);
                  }}
                />
                {x.sedeName}
                <span className="opacity-70">· {ESTADO[x.status]?.texto ?? x.status}</span>
              </label>
            );
          })}
          <button type="button" className="text-xs underline" onClick={() => setSeleccion(null)}>
            Todas
          </button>
          <button type="button" className="text-xs underline" onClick={() => setSeleccion([])}>
            Ninguna
          </button>
        </div>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {consolidado && insumos.length > 0 && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={() => descargarConsolidado(sedesVistas, insumos, fecha)}>
            <Download aria-hidden /> Descargar (Excel)
          </Button>
        </div>
      )}

      {consolidado && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th rowSpan={2} className="sticky left-0 z-10 bg-muted px-3 py-2 text-left font-medium">
                  Insumo
                </th>
                {[...sedesVistas.map((x) => ({ k: x.sede, t: x.sedeName })), { k: "__total", t: "Total" }].map((g) => (
                  <th
                    key={g.k}
                    colSpan={3}
                    className={cn(
                      "whitespace-nowrap border-l border-border px-3 pt-2 text-center font-semibold text-foreground",
                      g.k === "__total" && "bg-muted",
                    )}
                  >
                    {g.t}
                  </th>
                ))}
                {conBodega && (
                  <th rowSpan={2} className="border-l border-border px-3 py-2 text-right font-medium">
                    En bodega
                  </th>
                )}
                {conBodega && (
                  <th rowSpan={2} className="px-3 py-2 text-right font-medium">
                    Faltan
                  </th>
                )}
              </tr>
              <tr>
                {[...sedesVistas.map((x) => x.sede), "__total"].flatMap((k) =>
                  ["Compras", "Bodega", "Trasladable"].map((t, n) => (
                    <th
                      key={`${k}-${t}`}
                      className={cn(
                        "whitespace-nowrap px-3 pb-2 text-right font-medium",
                        n === 0 && "border-l border-border",
                        k === "__total" && "bg-muted",
                      )}
                    >
                      {t}
                    </th>
                  )),
                )}
              </tr>
            </thead>
            <tbody>
              {insumos.length === 0 && (
                <tr>
                  <td colSpan={2 + 3 * (sedesVistas.length + 1)} className="px-3 py-8 text-center text-sm text-muted-foreground">
                    Elige al menos una sede.
                  </td>
                </tr>
              )}
              {porSeccion(insumos).map((g) => (
                <Fragment key={g.seccion}>
                  <tr className="border-t border-border bg-muted/40">
                    <td
                      colSpan={1 + 3 * (sedesVistas.length + 1) + (conBodega ? 2 : 0)}
                      className="sticky left-0 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                    >
                      {g.seccion}
                    </td>
                  </tr>
                  {g.insumos.map((i) => {
                    const hay = bodega[i.productRef];
                    // ABA-14: si la bodega no alcanza, cuanto le tocaria a cada sede.
                    const reparto =
                      hay !== undefined && i.total > Math.max(0, hay)
                        ? repartir(Math.max(0, hay), i.porSede.map((x) => x.requested))
                        : null;
                    const faltan = hay === undefined ? 0 : Math.max(0, i.total - hay);
                    const porSede = new Map(i.porSede.map((x) => [x.sede, x]));
                    return (
                      <tr key={i.productRef} className="border-t border-border">
                        <td className="sticky left-0 z-10 min-w-56 max-w-72 bg-card px-3 py-2 font-medium">
                          {i.productName}
                          {i.modalidad && (
                            <span className="ml-2 text-[10px] font-normal uppercase tracking-wide text-muted-foreground">
                              {i.modalidad === "KARDEX" ? "Kardex" : i.modalidad === "MANUAL" ? "Manual" : "Frecuencia"}
                              {i.origen === "PROVEEDOR" ? " · proveedor directo" : ""}
                            </span>
                          )}
                          {!i.factor && (
                            <span className="block text-xs font-normal text-muted-foreground">
                              Falta en el maestro cómo lo alista la bodega
                            </span>
                          )}
                          {i.sedesConExceso > 0 && (
                            <span
                              className="ml-2 inline-flex items-center gap-1 text-xs font-normal text-[var(--warning,#b45309)]"
                              title="Alguna sede pidió más de su máximo o mucho más de lo sugerido, y lo justificó"
                            >
                              <AlertTriangle className="size-3" aria-hidden /> justificado
                            </span>
                          )}
                          {reparto && (
                            <span className="block text-xs font-normal text-[var(--warning,#b45309)]">
                              No alcanza: reparto sugerido{" "}
                              {i.porSede.map((x, k) => `${x.sedeName} ${cantidad(reparto[k] ?? 0, i.unit)}`).join(" · ")}
                              . Se ajusta al aprobar cada pedido.
                            </span>
                          )}
                        </td>
                        {sedesVistas.map((x) => {
                          const v = porSede.get(x.sede);
                          return (
                            <Tres
                              key={x.sede}
                              insumo={i}
                              c={v && v.requested ? columnas(i, v.requested) : null}
                              resaltar={!!v?.pasaElMaximo}
                            />
                          );
                        })}
                        <Tres insumo={i} c={i.total ? columnasDelTotal(i, elegidas) : null} total />
                        {conBodega && (
                          <td className="whitespace-nowrap border-l border-border px-3 py-2 text-right tabular-nums">
                            {hay === undefined ? "—" : cantidad(Math.max(0, hay), i.unit)}
                          </td>
                        )}
                        {conBodega && (
                          <td
                            className={cn(
                              "whitespace-nowrap px-3 py-2 text-right tabular-nums",
                              faltan > 0 && "font-semibold text-destructive",
                            )}
                          >
                            {faltan > 0 ? cantidad(faltan, i.unit) : "—"}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Como el consolidador en Excel: lo que pide cada sede está en Trasladable (la unidad del POS); Bodega es eso
        en la presentación de bodega y Compras, en la unidad en que se compra. La conversión sale del maestro de
        insumos.{" "}
        De cada sede cuenta lo despachado, o lo aprobado por compras, o lo que
        pidió; lo devuelto no cuenta.
        {conBodega
          ? " «Faltan» es lo que piden las sedes por encima de lo que hay en la bodega (la sede PLANTA del POS): ahí hay que decidir a quién se le despacha primero."
          : ""}
      </p>
    </div>
  );
}

/** Compras | Bodega | Trasladable de una sede (o del total), como en el Excel. */
function Tres({
  insumo,
  c,
  resaltar = false,
  total = false,
}: {
  insumo: ConsolidadoDelPedido["insumos"][number];
  c: Columnas | null;
  resaltar?: boolean;
  total?: boolean;
}) {
  const fondo = total ? "bg-muted/40 font-semibold" : "";
  if (c === null) {
    return (
      <>
        <td className={cn("border-l border-border px-3 py-2 text-right text-muted-foreground", fondo)}>—</td>
        <td className={cn("px-3 py-2", fondo)} />
        <td className={cn("px-3 py-2", fondo)} />
      </>
    );
  }
  const unidad = (u: string | null | undefined) =>
    u ? <span className="ml-1 text-[11px] font-normal text-muted-foreground">{u}</span> : null;
  return (
    <>
      <td className={cn("whitespace-nowrap border-l border-border px-3 py-2 text-right tabular-nums", fondo)}>
        {numeroCorto(c.compras)}
        {unidad(c.unidadCompras)}
      </td>
      <td className={cn("whitespace-nowrap px-3 py-2 text-right tabular-nums", fondo)}>
        {c.bodega === null ? "—" : <>{numeroCorto(c.bodega)}{unidad(insumo.unidadBodega)}</>}
      </td>
      <td
        className={cn(
          "whitespace-nowrap px-3 py-2 text-right tabular-nums",
          fondo,
          resaltar && "font-semibold text-[var(--warning,#b45309)]",
        )}
        title={resaltar ? "Pidió más de lo normal y lo justificó" : undefined}
      >
        {numeroCorto(c.trasladable)}
        {unidad(insumo.unit)}
      </td>
    </>
  );
}

export function descargarConsolidado(
  sedes: { sede: string; sedeName: string }[],
  insumos: ConsolidadoDelPedido["insumos"],
  fecha: string,
) {
  const blob = new Blob([aCsv(sedes, insumos)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `consolidado-${fecha}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
