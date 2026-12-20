"use client";

import { useState, useTransition } from "react";
import { GitCompareArrows } from "lucide-react";

import { detalleConciliacionLuciaAction, pendientesConciliacionLuciaAction } from "@/lib/actions/catalogo-lucia";
import {
  CONFLICTOS,
  FILTRO_DE_PENDIENTES,
  SITUACIONES,
  dondeSeCorrige,
  externas,
  recuperables,
  type DetalleDePendiente,
  type FiltroDePendientes,
  type InformeDeStock,
  type PaginaDePendientes,
  type PendienteConCandidatos,
  type SituacionDeStock,
} from "@/lib/conciliacion-lucia";
import { formatCop } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import { DetalleDeReferencia, type PermisosDeConciliacion } from "@/components/productos/lucia/detalle-de-referencia";
import { InsigniaDeCoincidencia } from "@/components/productos/lucia/revision-de-conciliacion";

const POR_PAGINA = 25;
const numero = (n: number) => n.toLocaleString("es-CO");
const claveDe = (p: { empresa: string; luciaId: number }) => `${p.empresa}:${p.luciaId}`;

/**
 * El stock rechazado de la ultima carga, frente a la conciliacion: cuantas
 * filas se recuperan resolviendo aqui o con una nueva carga, y cuantas piden
 * corregir algo fuera de mezzi. No vuelve a importar nada.
 */
export function StockRechazadoDeLucia({ informe }: { informe: InformeDeStock }) {
  if (!informe.importacion) return null;
  const total = informe.filasRechazadas + informe.celdasRechazadas;
  if (total === 0) return null;
  const situaciones = (Object.keys(SITUACIONES) as SituacionDeStock[]).filter((s) => (informe.conteo[s] ?? 0) > 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Stock rechazado en la ultima carga</CardTitle>
        <CardDescription>
          {informe.archivo ? `${informe.archivo} · ` : ""}
          {numero(informe.filasRechazadas)} filas y {numero(informe.celdasRechazadas)} celdas rechazadas. Resolver aqui no
          carga unidades: cuando las referencias esten vinculadas, sube el stock otra vez.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p>
          <span className="font-medium">{numero(recuperables(informe.conteo))}</span> se recuperan resolviendo aqui o con
          una nueva carga · <span className="font-medium">{numero(externas(informe.conteo))}</span> piden corregir algo en
          Lucia o fuera de fuldu.
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {situaciones.map((s) => (
            <li key={s} className="rounded-md border border-border p-2 text-xs">
              <p className="font-medium">
                {SITUACIONES[s].texto}: {numero(informe.conteo[s] ?? 0)}
              </p>
              <p className="text-muted-foreground">{SITUACIONES[s].explicacion}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function ResumenDeLaReferencia({ p }: { p: PendienteConCandidatos }) {
  const r = p.referencia;
  const mejor = p.candidatos[0];
  const enLucia = dondeSeCorrige(r) === "LUCIA";
  return (
    <div className="min-w-0 space-y-1">
      <p className="font-medium break-words">{r.nombre ?? "(sin nombre en Lucia)"}</p>
      <p className="text-xs text-muted-foreground">
        <span className="font-mono">{r.codigo ?? "(sin codigo)"}</span> · id {r.luciaId} · empresa {r.empresa}
        {r.marca ? ` · ${r.marca}` : ""}
        {r.precioCentavos !== null ? ` · ${formatCop(r.precioCentavos)}` : ""}
      </p>
      <div className="flex flex-wrap items-center gap-1">
        {p.estado === "CONFLICTO_LUCIA" ? (
          <Badge variant="danger">{p.conflicto ? CONFLICTOS[p.conflicto] : "Conflicto en Lucia"}</Badge>
        ) : (
          <Badge variant="warning">Pendiente</Badge>
        )}
        {enLucia && p.estado !== "CONFLICTO_LUCIA" && (
          <Badge variant="danger">{r.codigo ? "Codigo repetido en Lucia" : "Sin codigo en Lucia"}</Badge>
        )}
        {mejor ? (
          <span className="text-xs text-muted-foreground">
            <InsigniaDeCoincidencia coincidencia={mejor.coincidencia} /> {mejor.candidato.titulo}
            {p.candidatos.length > 1 ? ` y ${p.candidatos.length - 1} mas` : ""}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">Sin candidatos en fuldu</span>
        )}
      </div>
      {p.nota && <p className="text-xs text-muted-foreground">Nota: {p.nota}</p>}
    </div>
  );
}

/**
 * Pendientes de conciliacion (Fase 2): las referencias de Lucia que quedaron
 * sin resolver en importaciones ya aplicadas, sin volver a subir el archivo.
 * Cada una se abre con su comparacion y sus candidatos; vincular, crear o
 * corregir siempre pasa por la vista previa del backend.
 */
export function ConciliacionDeLucia({
  businessId,
  inicial,
  stock,
  permisos,
}: {
  businessId: string;
  inicial: PaginaDePendientes;
  /** Null si no hay carga de stock o no se pudo leer. */
  stock: InformeDeStock | null;
  permisos: PermisosDeConciliacion;
}) {
  const [pagina, setPagina] = useState(inicial);
  const [filtro, setFiltro] = useState<FiltroDePendientes>(FILTRO_DE_PENDIENTES);
  const [texto, setTexto] = useState("");
  const [abierta, setAbierta] = useState<{ clave: string; detalle: DetalleDePendiente } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [cargando, startCarga] = useTransition();

  function cargar(f: FiltroDePendientes, p: number) {
    startCarga(async () => {
      setError(null);
      const r = await pendientesConciliacionLuciaAction(businessId, f, p, POR_PAGINA);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      // Al resolver la ultima de una pagina, la anterior.
      if (r.valor.pendientes.length === 0 && p > 0) {
        const previa = await pendientesConciliacionLuciaAction(businessId, f, p - 1, POR_PAGINA);
        if (previa.ok) setPagina(previa.valor);
        return;
      }
      setPagina(r.valor);
    });
  }

  function cambiar(f: FiltroDePendientes) {
    setFiltro(f);
    setAbierta(null);
    cargar(f, 0);
  }

  function abrir(p: PendienteConCandidatos) {
    const clave = claveDe(p.referencia);
    if (abierta?.clave === clave) {
      setAbierta(null);
      return;
    }
    startCarga(async () => {
      setError(null);
      const r = await detalleConciliacionLuciaAction(businessId, p.referencia.empresa, p.referencia.luciaId);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setAbierta({ clave, detalle: r.valor });
    });
  }

  function trasCambio(mensaje: string) {
    setAviso(mensaje);
    const actual = abierta;
    startCarga(async () => {
      const r = await pendientesConciliacionLuciaAction(businessId, filtro, pagina.pagina, POR_PAGINA);
      if (r.ok) setPagina(r.valor);
      // Si sigue pendiente (dejada, conflicto, otro producto), se vuelve a leer para ver el historial nuevo.
      if (actual) {
        const [empresa, id] = actual.clave.split(":");
        const d = await detalleConciliacionLuciaAction(businessId, empresa, Number(id));
        setAbierta(d.ok && d.valor.estado !== null ? { clave: actual.clave, detalle: d.valor } : null);
      }
    });
  }

  const totalPaginas = Math.max(1, Math.ceil(pagina.total / POR_PAGINA));
  const conteo = pagina.conteo;

  return (
    <div className="space-y-6">
      {stock && <StockRechazadoDeLucia informe={stock} />}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GitCompareArrows className="size-4" aria-hidden />
            Pendientes de conciliacion
          </CardTitle>
          <CardDescription>
            Referencias de Lucia que quedaron sin resolver en importaciones ya aplicadas. Compara cada una con los
            productos de fuldu que se le parecen: vincula si es exactamente el mismo articulo, crea el producto si no
            existe, o marca que el codigo se corrige en Lucia. Nada se vincula solo y ninguna de estas acciones mueve
            inventario.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm">
            {numero(conteo.PENDIENTE ?? 0)} pendientes · {numero(conteo.CONFLICTO_LUCIA ?? 0)} para corregir en Lucia
            {pagina.empresaDelNegocio ? ` · empresa ${pagina.empresaDelNegocio} de Lucia` : ""}
          </p>
          {pagina.empresaDelNegocio === null && (
            <Alert variant="warning">
              No se sabe cual es la empresa de Lucia del negocio: definela en Identificacion en Lucia para poder vincular.
            </Alert>
          )}
          {!permisos.vincular && (
            <Alert variant="info">Puedes consultar y anotar decisiones; vincular necesita el permiso de editar productos.</Alert>
          )}

          <form
            className="grid gap-2 sm:grid-cols-[1fr_14rem]"
            onSubmit={(e) => {
              e.preventDefault();
              cambiar({ ...filtro, q: texto });
            }}
          >
            <SearchInput
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Nombre, codigo o id de Lucia"
              aria-label="Buscar referencia"
            />
            <SelectNative
              value={filtro.estado}
              onChange={(e) => cambiar({ ...filtro, estado: e.target.value as FiltroDePendientes["estado"] })}
              aria-label="Estado"
            >
              <option value="">Todas</option>
              <option value="PENDIENTE">Pendientes</option>
              <option value="CONFLICTO_LUCIA">Para corregir en Lucia</option>
            </SelectNative>
          </form>

          <p className="text-sm text-muted-foreground" aria-live="polite">
            {cargando ? "Cargando..." : `${numero(pagina.total)} referencias con estos filtros`}
          </p>
          {error && <Alert variant="error">{error}</Alert>}
          {aviso && <Alert variant="success">{aviso}</Alert>}

          {pagina.pendientes.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay referencias pendientes con estos filtros.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {pagina.pendientes.map((p) => {
                const clave = claveDe(p.referencia);
                const estaAbierta = abierta?.clave === clave;
                return (
                  <li key={clave} className="space-y-3 p-3 text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <ResumenDeLaReferencia p={p} />
                      <Button size="sm" variant={estaAbierta ? "ghost" : "outline"} onClick={() => abrir(p)} disabled={cargando}>
                        {estaAbierta ? "Cerrar" : "Revisar"}
                      </Button>
                    </div>
                    {estaAbierta && abierta && (
                      <DetalleDeReferencia
                        key={`${clave}-${abierta.detalle.historial.length}`}
                        businessId={businessId}
                        detalle={abierta.detalle}
                        permisos={permisos}
                        onCambio={trasCambio}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {totalPaginas > 1 && (
            <Pagination
              page={pagina.pagina + 1}
              totalPages={totalPaginas}
              pageSize={POR_PAGINA}
              onPageChange={(p) => {
                setAbierta(null);
                cargar(filtro, p - 1);
              }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
