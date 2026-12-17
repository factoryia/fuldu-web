"use client";

import { Fragment, useState, useTransition } from "react";
import Link from "next/link";
import { Download } from "lucide-react";

import { identificacionLuciaAction } from "@/lib/actions/catalogo-lucia";
import {
  ESTADOS_IDENTIFICACION,
  EXPLICACIONES,
  FILTRO_INICIAL,
  INVENTARIOS,
  VENTAS,
  comoParametros,
  existenciasEnLinea,
  porcentaje,
  tono,
  type EstadoIdentificacion,
  type FiltroIdentificacion,
  type PaginaIdentificacion,
  type ResumenIdentificacion,
  type SombraIdentificacion,
} from "@/lib/identificacion-lucia";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { CorregirVinculo } from "@/components/productos/lucia/corregir-vinculo";
import { EmpresaDeLucia } from "@/components/productos/lucia/empresa-de-lucia";

const POR_PAGINA = 25;

const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : "-";
const numero = (n: number) => n.toLocaleString("es-CO");

/**
 * Identificacion en Lucia (Fase 1): cuantos productos sabe identificar Lucia,
 * cuales no y por que. Solo lee: nada aqui cambia un producto ni un vinculo.
 */
export function IdentificacionEnLucia({
  businessId,
  resumen,
  inicial,
  sombra,
  puedeCorregir = false,
}: {
  businessId: string;
  resumen: ResumenIdentificacion;
  inicial: PaginaIdentificacion;
  /** Null si no se pudo cargar: el resto sigue. */
  sombra: SombraIdentificacion | null;
  /** PUT_PRODUCTOS: puede pasar un vinculo al producto correcto (Fase 2), con vista previa. */
  puedeCorregir?: boolean;
}) {
  const [filtro, setFiltro] = useState<FiltroIdentificacion>(FILTRO_INICIAL);
  const [texto, setTexto] = useState("");
  const [pagina, setPagina] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  /** El producto cuyo vinculo se esta corrigiendo. */
  const [corrigiendo, setCorrigiendo] = useState<string | null>(null);
  const [cargando, startCarga] = useTransition();

  function cargar(nuevo: FiltroIdentificacion, page: number) {
    setFiltro(nuevo);
    startCarga(async () => {
      const r = await identificacionLuciaAction(businessId, nuevo, page);
      if (r.ok) {
        setPagina(r.valor);
        setError(null);
      } else {
        setError(r.message);
      }
    });
  }

  const cambiar = (parcial: Partial<FiltroIdentificacion>) => cargar({ ...filtro, ...parcial }, 0);
  const total = resumen.comerciales;
  const totalPaginas = Math.max(1, Math.ceil(pagina.total / POR_PAGINA));
  const exportar = `/api/productos/lucia/identificacion?${new URLSearchParams([
    ["businessId", businessId],
    ...comoParametros(filtro).entries(),
  ])}`;

  const tarjetas: {
    titulo: string;
    valor: number;
    base: number;
    deQue: string;
    ayuda: string;
    filtro: Partial<FiltroIdentificacion>;
    tono?: "success" | "warning" | "danger";
  }[] = [
    {
      titulo: "Correctamente identificados",
      valor: resumen.validas,
      base: total,
      deQue: "productos",
      ayuda: EXPLICACIONES.VALIDA,
      filtro: { estado: "VALIDA" },
      tono: "success",
    },
    {
      titulo: "Sin vinculo",
      valor: resumen.sinVinculo,
      base: total,
      deQue: "productos",
      ayuda: EXPLICACIONES.SIN_VINCULO,
      filtro: { estado: "SIN_VINCULO" },
    },
    {
      titulo: "Sin codigo",
      valor: resumen.sinCodigo,
      base: total,
      deQue: "productos",
      ayuda: EXPLICACIONES.SIN_CODIGO,
      filtro: { estado: "SIN_CODIGO" },
    },
    {
      titulo: "Codigos repetidos",
      valor: resumen.codigoRepetido,
      base: total,
      deQue: "productos",
      ayuda: EXPLICACIONES.CODIGO_REPETIDO,
      filtro: { estado: "CODIGO_REPETIDO" },
      tono: "danger",
    },
    {
      titulo: "Vendibles sin identificacion valida",
      valor: resumen.vendiblesSinIdentificacion,
      base: resumen.vendibles,
      deQue: "que se pueden pedir hoy",
      ayuda: "Se pueden pedir hoy (publicados, disponibles, con precio y sin agotar) y Lucia no los identificaria.",
      filtro: { venta: "SE_PUEDE_PEDIR", pendientes: true },
      tono: "warning",
    },
    {
      titulo: "Pendientes de revision",
      valor: resumen.pendientesDeRevision,
      base: total,
      deQue: "productos",
      ayuda:
        "Con un problema propio (sin vinculo, sin codigo, repetido...) y publicados o con unidades: son los que pueden afectar ventas y facturacion.",
      filtro: { pendientes: true },
      tono: "warning",
    },
  ];

  return (
    <div className="space-y-6">
      <Avisos resumen={resumen} />
      <EmpresaDeLucia businessId={businessId} resumen={resumen} onCambio={() => cargar(filtro, 0)} />

      <section aria-label="Indicadores" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tarjetas.map((t) => (
          <button
            key={t.titulo}
            type="button"
            onClick={() => cargar({ ...FILTRO_INICIAL, ...t.filtro }, 0)}
            className="rounded-xl border border-border bg-card p-4 text-left transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
          >
            <p className="text-sm font-medium text-muted-foreground">{t.titulo}</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span
                className={
                  t.tono === "success"
                    ? "text-2xl font-semibold text-[var(--success)]"
                    : t.tono === "danger"
                      ? "text-2xl font-semibold text-destructive"
                      : t.tono === "warning"
                        ? "text-2xl font-semibold text-[var(--warning,#b45309)]"
                        : "text-2xl font-semibold"
                }
              >
                {numero(t.valor)}
              </span>
              <span className="text-sm text-muted-foreground">
                {porcentaje(t.valor, t.base)} de {numero(t.base)} {t.deQue}
              </span>
            </p>
            <p className="mt-2 text-xs text-muted-foreground">{t.ayuda}</p>
          </button>
        ))}
      </section>

      <p className="text-xs text-muted-foreground">
        {numero(total)} productos comerciales · {numero(resumen.publicados)} publicados (
        {numero(resumen.publicadosSinIdentificacion)} sin identificacion valida) · {numero(resumen.conInventario)} con
        unidades ({numero(resumen.conInventarioSinIdentificacion)} sin identificacion valida)
        {resumen.otraEmpresa > 0 && ` · ${numero(resumen.otraEmpresa)} de otra empresa`}
        {resumen.ausentes > 0 && ` · ${numero(resumen.ausentes)} ya no vienen en Lucia`}
        {resumen.empresaSinDefinir > 0 && ` · ${numero(resumen.empresaSinDefinir)} con la empresa del negocio sin definir`}
        {resumen.historicos > 0 &&
          ` · ${numero(resumen.historicos)} registros historicos de uniones, aparte (no son pendientes)`}
        . Calculado el {new Date(resumen.calculadoEn).toLocaleString("es-CO")}.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Diagnostico por producto</CardTitle>
          <CardDescription>
            El estado sale del vinculo oficial con Lucia y de la ultima exportacion aplicada, en el momento. El SKU de
            mezzi no cuenta como codigo de Lucia.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            role="search"
            className="grid gap-3 md:grid-cols-2 xl:grid-cols-4"
            onSubmit={(e) => {
              e.preventDefault();
              cambiar({ q: texto });
            }}
          >
            <SearchInput
              aria-label="Buscar por nombre, SKU o codigo de Lucia"
              placeholder="Nombre, SKU, codigo o id de Lucia"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={100}
            />
            <SelectNative
              aria-label="Estado de identificacion"
              value={filtro.estado}
              onChange={(e) => cambiar({ estado: e.target.value as FiltroIdentificacion["estado"] })}
            >
              <option value="">Todos los estados</option>
              {(Object.keys(ESTADOS_IDENTIFICACION) as EstadoIdentificacion[]).map((e) => (
                <option key={e} value={e}>
                  {ESTADOS_IDENTIFICACION[e]}
                </option>
              ))}
            </SelectNative>
            <SelectNative
              aria-label="Publicacion"
              value={filtro.publicado}
              onChange={(e) => cambiar({ publicado: e.target.value as FiltroIdentificacion["publicado"] })}
            >
              <option value="">Publicados y sin publicar</option>
              <option value="true">Publicados</option>
              <option value="false">Sin publicar</option>
            </SelectNative>
            <SelectNative
              aria-label="Condicion de venta"
              value={filtro.venta}
              onChange={(e) => cambiar({ venta: e.target.value as FiltroIdentificacion["venta"] })}
            >
              <option value="">Cualquier condicion de venta</option>
              {Object.entries(VENTAS).map(([v, etiqueta]) => (
                <option key={v} value={v}>
                  {etiqueta}
                </option>
              ))}
            </SelectNative>
            <SelectNative
              aria-label="Inventario"
              value={filtro.inventario}
              onChange={(e) => cambiar({ inventario: e.target.value as FiltroIdentificacion["inventario"] })}
            >
              <option value="">Con o sin inventario</option>
              {Object.entries(INVENTARIOS).map(([v, etiqueta]) => (
                <option key={v} value={v}>
                  {etiqueta}
                </option>
              ))}
            </SelectNative>
            <SelectNative
              aria-label="Disponibilidad"
              value={filtro.disponible}
              onChange={(e) => cambiar({ disponible: e.target.value as FiltroIdentificacion["disponible"] })}
            >
              <option value="">Disponibles y no disponibles</option>
              <option value="true">Disponibles</option>
              <option value="false">No disponibles</option>
            </SelectNative>
            <SelectNative
              aria-label="Tipo de producto"
              value={filtro.tipo}
              onChange={(e) => cambiar({ tipo: e.target.value as FiltroIdentificacion["tipo"] })}
            >
              <option value="COMERCIALES">Productos comerciales</option>
              <option value="HISTORICOS">Registros historicos de uniones</option>
              <option value="TODOS">Todos</option>
            </SelectNative>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={filtro.pendientes} onChange={(e) => cambiar({ pendientes: e.target.checked })} />
              Solo pendientes de revision
            </label>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {cargando ? "Cargando..." : `${numero(pagina.total)} productos con estos filtros`}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setTexto("");
                  cargar(FILTRO_INICIAL, 0);
                }}
                disabled={cargando}
              >
                Limpiar filtros
              </Button>
              <a
                href={exportar}
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium hover:bg-accent"
                title="Con los mismos filtros. Los codigos van como texto para que Excel no los convierta."
              >
                <Download className="size-4" aria-hidden />
                Exportar CSV
              </a>
            </div>
          </div>

          {error && <Alert variant="error">{error}</Alert>}
          {aviso && <Alert variant="success">{aviso}</Alert>}

          {pagina.productos.length === 0 ? (
            <p className="text-sm text-muted-foreground">Ningun producto cumple estos filtros.</p>
          ) : (
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Producto</TableHeaderCell>
                  <TableHeaderCell>Lucia</TableHeaderCell>
                  <TableHeaderCell>Identificacion</TableHeaderCell>
                  <TableHeaderCell>Publicacion y venta</TableHeaderCell>
                  <TableHeaderCell>Inventario</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {pagina.productos.map((p) => (
                  <Fragment key={p.productId}>
                    <TableRow className="align-top">
                      <TableCell className="min-w-56">
                        <Link href={`/admin/productos/${p.productId}`} className="font-medium hover:underline">
                          {p.titulo}
                        </Link>
                        <p className="font-mono text-xs text-muted-foreground break-all">SKU {p.sku}</p>
                        {p.historico && (
                          <Badge variant="neutral" className="mt-1">
                            Registro historico
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="min-w-40">
                        {p.luciaId === null ? (
                          <span className="text-muted-foreground">Sin vinculo</span>
                        ) : (
                          <>
                            <p className="font-mono break-all">{p.codigoLucia ?? "(sin codigo)"}</p>
                            <p className="text-xs text-muted-foreground">
                              Id {p.luciaId} · empresa {p.empresaLucia}
                            </p>
                            {p.sincronizadoEn && (
                              <p className="text-xs text-muted-foreground">Sincronizado {fecha(p.sincronizadoEn)}</p>
                            )}
                            {puedeCorregir && !p.historico && p.empresaLucia && corrigiendo !== p.productId && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="mt-1 h-7 px-2 text-xs"
                                onClick={() => {
                                  setAviso(null);
                                  setCorrigiendo(p.productId);
                                }}
                              >
                                Corregir vinculo
                              </Button>
                            )}
                          </>
                        )}
                      </TableCell>
                      <TableCell className="min-w-64">
                        {p.historico ? (
                          <Badge variant="neutral">Registro historico</Badge>
                        ) : (
                          <Badge variant={tono(p.estado)}>{ESTADOS_IDENTIFICACION[p.estado]}</Badge>
                        )}
                        {p.pideRevision && <Badge variant="warning" className="ml-1">Revisar</Badge>}
                        <p className="mt-1 text-xs text-muted-foreground">{p.motivo}</p>
                      </TableCell>
                      <TableCell className="min-w-36 text-xs">
                        <p>{p.publicado ? "Publicado" : "Sin publicar"}</p>
                        <p className="text-muted-foreground">{p.disponible ? "Disponible" : "No disponible"}</p>
                        <p className="text-muted-foreground">{VENTAS[p.venta]}</p>
                      </TableCell>
                      <TableCell className="min-w-40 text-xs">
                        <p>{INVENTARIOS[p.inventario]}</p>
                        {p.stock !== null && <p className="text-muted-foreground">Vendible: {numero(p.stock)}</p>}
                        {p.existencias.length > 0 && (
                          <p className="text-muted-foreground">{existenciasEnLinea(p.existencias)}</p>
                        )}
                      </TableCell>
                    </TableRow>
                    {corrigiendo === p.productId && p.luciaId !== null && p.empresaLucia && (
                      <TableRow>
                        <TableCell colSpan={5}>
                          <CorregirVinculo
                            businessId={businessId}
                            empresa={p.empresaLucia}
                            luciaId={p.luciaId}
                            onHecho={(m) => {
                              setCorrigiendo(null);
                              setAviso(m);
                              cargar(filtro, pagina.pagina);
                            }}
                            onCerrar={() => setCorrigiendo(null)}
                          />
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}

          {totalPaginas > 1 && (
            <Pagination
              page={pagina.pagina + 1}
              totalPages={totalPaginas}
              pageSize={POR_PAGINA}
              onPageChange={(p) => cargar(filtro, p - 1)}
            />
          )}
        </CardContent>
      </Card>

      <SombraDeLucia sombra={sombra} />
    </div>
  );
}

/** Lo que hay que leer antes de creerle a los numeros. */
function Avisos({ resumen }: { resumen: ResumenIdentificacion }) {
  return (
    <div className="space-y-3">
      {!resumen.usaLucia && (
        <Alert variant="info">
          Este negocio todavia no tiene un catalogo de Lucia (ni exportaciones aplicadas ni vinculos): el diagnostico
          aplica cuando se sube la primera exportacion.
        </Alert>
      )}
      {resumen.usaLucia && resumen.datosViejos && (
        <Alert variant="warning" title="Datos de Lucia posiblemente desactualizados">
          {resumen.ultimaExportacion
            ? `Los codigos salen de la ultima exportacion aplicada (${fecha(resumen.ultimaExportacion)}).`
            : "Todavia no se ha aplicado ninguna exportacion de Lucia."}{" "}
          Lo que haya cambiado en Lucia despues no se ve aqui: sube una exportacion nueva en Sincronizacion.
        </Alert>
      )}
    </div>
  );
}

/** Lo que vio el modo sombra: que ventas se habrian rechazado. Nada se bloqueo. */
function SombraDeLucia({ sombra }: { sombra: SombraIdentificacion | null }) {
  if (!sombra) return null;
  const suma = (op: "COTIZACION" | "PEDIDO") =>
    sombra.dias
      .filter((d) => d.operacion === op)
      .reduce(
        (a, d) => ({
          evaluadas: a.evaluadas + d.evaluadas,
          rechazo: a.rechazo + d.seHabrianRechazado,
          porElProducto: a.porElProducto + d.porElProducto,
        }),
        { evaluadas: 0, rechazo: 0, porElProducto: 0 },
      );
  const cotizaciones = suma("COTIZACION");
  const pedidos = suma("PEDIDO");
  return (
    <Card>
      <CardHeader>
        <CardTitle>Modo sombra en las ventas</CardTitle>
        <CardDescription>
          Cotizaciones y pedidos desde el {fecha(sombra.desde)} que llevaban productos sin identificacion valida. No se
          bloqueo ninguna venta: esto solo muestra que se habria rechazado si la restriccion estuviera activa.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {!sombra.encendida && <Alert variant="info">El modo sombra esta apagado en este servidor.</Alert>}
        <p>
          Cotizaciones: {numero(cotizaciones.rechazo)} de {numero(cotizaciones.evaluadas)} se habrian rechazado (
          {numero(cotizaciones.porElProducto)} por un problema del producto)
          {" · "}Pedidos: {numero(pedidos.rechazo)} de {numero(pedidos.evaluadas)} se habrian rechazado (
          {numero(pedidos.porElProducto)} por un problema del producto).
        </p>
        {cotizaciones.rechazo + pedidos.rechazo > cotizaciones.porElProducto + pedidos.porElProducto && (
          <p className="text-xs text-muted-foreground">
            Las demas solo llevaban productos con la empresa del negocio sin definir: se resuelven definiendola, no
            producto por producto.
          </p>
        )}
        {sombra.productos.length > 0 && (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {sombra.productos.map((p) => (
              <li key={`${p.productId}-${p.operacion}`} className="flex flex-wrap items-center justify-between gap-2 p-3">
                <span className="min-w-0">
                  <span className="font-medium break-words">{p.titulo ?? "(producto borrado)"}</span>{" "}
                  <span className="text-xs text-muted-foreground">
                    {p.operacion === "PEDIDO" ? "pedidos" : "cotizaciones"} · {numero(p.veces)}{" "}
                    {p.veces === 1 ? "vez" : "veces"} · ultima {fecha(p.ultimaVez)}
                  </span>
                </span>
                <span className="flex gap-1">
                  <Badge variant={tono(p.estadoEntonces)}>Entonces: {ESTADOS_IDENTIFICACION[p.estadoEntonces]}</Badge>
                  {p.estadoHoy && <Badge variant={tono(p.estadoHoy)}>Hoy: {ESTADOS_IDENTIFICACION[p.estadoHoy]}</Badge>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
