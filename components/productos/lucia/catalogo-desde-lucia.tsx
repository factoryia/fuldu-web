"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";

import {
  ausenciasLuciaAction,
  historialLuciaAction,
  previsualizarLuciaAction,
  revisarAusenciaLuciaAction,
} from "@/lib/actions/catalogo-lucia";
import {
  ESTADOS,
  interrumpida,
  type AusenciaLucia,
  type DuplicadosLucia,
  type HistorialLucia,
  type ImportacionLucia,
  type ModoLucia,
  type PaginaLucia,
  type PanoramaLucia,
} from "@/lib/catalogo-lucia";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { SelectNative } from "@/components/ui/select-native";
import { Tabs } from "@/components/ui/tabs";
import { DuplicadosDeLucia } from "@/components/productos/lucia/duplicados-de-lucia";
import { VistaDeImportacion } from "@/components/productos/lucia/vista-de-importacion";

const POR_PAGINA_HISTORIAL = 20;
const POR_PAGINA_NOVEDADES = 25;

const fecha = (iso: string | null) => (iso ? new Date(iso).toLocaleString("es-CO") : "-");

/**
 * Catalogo desde Lucia (V241): subir la exportacion oficial, revisar la vista
 * previa, confirmar, y ver novedades e historial. La identidad de cada
 * producto es su id de Lucia; nada se borra ni se desactiva por no venir.
 */
export function CatalogoDesdeLucia({
  businessId,
  panorama,
  historialInicial,
  novedadesIniciales,
  duplicadosIniciales,
}: {
  businessId: string;
  panorama: PanoramaLucia;
  historialInicial: HistorialLucia;
  novedadesIniciales: PaginaLucia<AusenciaLucia>;
  /** Null si no se pudieron calcular: el resto de la pantalla sigue. */
  duplicadosIniciales: DuplicadosLucia | null;
}) {
  const router = useRouter();
  const [activa, setActiva] = useState<ImportacionLucia | null>(null);
  const [modo, setModo] = useState<ModoLucia>(panorama.vinculos === 0 ? "CONCILIACION" : "SINCRONIZACION");
  const [empresa, setEmpresa] = useState(panorama.empresaSugerida ?? "");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [historial, setHistorial] = useState(historialInicial);
  const [paginaHistorial, setPaginaHistorial] = useState(0);
  const [novedades, setNovedades] = useState(novedadesIniciales);
  const [estadoNovedades, setEstadoNovedades] = useState<string>("ABIERTA");
  const [paginaNovedades, setPaginaNovedades] = useState(0);
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [trabajando, startTrabajo] = useTransition();

  function subir() {
    if (!archivo) {
      setError("Elige la exportacion de productos de Lucia (.xlsx).");
      return;
    }
    const datos = new FormData();
    datos.append("file", archivo);
    datos.append("empresa", empresa);
    datos.append("modo", modo);
    startTrabajo(async () => {
      setError(null);
      const r = await previsualizarLuciaAction(businessId, datos);
      if (!r.ok) setError(r.message);
      else setActiva(r.valor);
    });
  }

  function cargarHistorial(pagina: number) {
    startTrabajo(async () => {
      const r = await historialLuciaAction(businessId, pagina);
      if (r.ok) {
        setHistorial(r.valor);
        setPaginaHistorial(pagina);
      }
    });
  }

  function cargarNovedades(estado: string, pagina: number) {
    startTrabajo(async () => {
      const r = await ausenciasLuciaAction(businessId, estado || undefined, pagina);
      if (r.ok) {
        setNovedades(r.valor);
        setEstadoNovedades(estado);
        setPaginaNovedades(pagina);
      }
    });
  }

  function revisar(a: AusenciaLucia) {
    startTrabajo(async () => {
      const r = await revisarAusenciaLuciaAction(businessId, a.id, notas[a.id] ?? "");
      if (!r.ok) setError(r.message);
      else cargarNovedades(estadoNovedades, paginaNovedades);
    });
  }

  if (activa) {
    return (
      <VistaDeImportacion
        key={activa.id}
        businessId={businessId}
        inicial={activa}
        puedeCambiarCostos={panorama.puedeCambiarCostos}
        usuarios={historial.usuarios}
        onCerrar={() => {
          setActiva(null);
          cargarHistorial(0);
          cargarNovedades(estadoNovedades, 0);
          router.refresh();
        }}
      />
    );
  }

  const totalHistorial = Math.max(1, Math.ceil(historial.importaciones.total / POR_PAGINA_HISTORIAL));
  const totalNovedades = Math.max(1, Math.ceil(novedades.total / POR_PAGINA_NOVEDADES));
  const quien = (id: string | null) => (id ? historial.usuarios[id] ?? "-" : "-");

  return (
    <div className="space-y-6">
      {error && <Alert variant="error">{error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Subir la exportacion de Lucia</CardTitle>
          <CardDescription>
            En Lucia: Catalogo, Productos, Exportar. Sube ese archivo tal cual. Primero veras que pasaria; nada cambia
            hasta que confirmes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="space-y-1 text-sm">
              <span className="font-medium">Que hacer</span>
              <SelectNative value={modo} onChange={(e) => setModo(e.target.value as ModoLucia)}>
                <option value="CONCILIACION">Conciliacion inicial (no crea productos)</option>
                <option value="SINCRONIZACION">Sincronizacion (actualiza y crea los nuevos)</option>
              </SelectNative>
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium">Empresa en Lucia</span>
              <Input value={empresa} onChange={(e) => setEmpresa(e.target.value)} inputMode="numeric" placeholder="4" />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium">Archivo</span>
              <Input
                type="file"
                accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            {panorama.vinculos > 0
              ? `${panorama.vinculos.toLocaleString("es-CO")} productos ya estan vinculados con Lucia.`
              : "Todavia no hay productos vinculados: empieza con la conciliacion inicial."}{" "}
            Un producto que deja de venir en el archivo no se desactiva ni se borra: queda como novedad.
          </p>
          <Button onClick={subir} disabled={trabajando || !archivo}>
            <Upload className="size-4" aria-hidden />
            {trabajando ? "Leyendo..." : "Revisar archivo"}
          </Button>
        </CardContent>
      </Card>

      {duplicadosIniciales && <DuplicadosDeLucia businessId={businessId} inicial={duplicadosIniciales} />}

      <Card>
        <CardHeader>
          <CardTitle>Novedades</CardTitle>
          <CardDescription>
            Productos vinculados que dejaron de venir en la exportacion. Lucia no dice si se inactivaron o se borraron:
            revisalos alla y marcalos como revisados.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Tabs
            tabs={[
              { id: "ABIERTA", label: "Abiertas" },
              { id: "REVISADA", label: "Revisadas" },
              { id: "RESUELTA", label: "Volvieron" },
              { id: "", label: "Todas" },
            ]}
            active={estadoNovedades}
            onChange={(id) => cargarNovedades(id, 0)}
          />
          {novedades.elementos.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay novedades aqui.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {novedades.elementos.map((a) => (
                <li key={a.id} className="space-y-2 p-3 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium break-words">{a.titulo ?? a.luciaNombre ?? "(producto borrado en mezzi)"}</p>
                      <p className="text-xs text-muted-foreground">
                        Id de Lucia {a.luciaId} · SKU {a.sku ?? "-"} · no vino {a.veces}{" "}
                        {a.veces === 1 ? "vez" : "veces"} · desde {fecha(a.primeraVez)} · ultima {fecha(a.ultimaVez)}
                      </p>
                      {a.nota && <p className="text-xs">Nota: {a.nota}</p>}
                    </div>
                    <Badge variant={a.estado === "ABIERTA" ? "warning" : a.estado === "RESUELTA" ? "success" : "neutral"}>
                      {a.estado === "ABIERTA" ? "Abierta" : a.estado === "REVISADA" ? "Revisada" : "Volvio"}
                    </Badge>
                  </div>
                  {a.estado === "ABIERTA" && (
                    <div className="flex flex-wrap gap-2">
                      <Input
                        className="max-w-sm"
                        placeholder="Nota (opcional): que paso en Lucia"
                        value={notas[a.id] ?? ""}
                        onChange={(e) => setNotas((n) => ({ ...n, [a.id]: e.target.value }))}
                      />
                      <Button size="sm" variant="outline" onClick={() => revisar(a)} disabled={trabajando}>
                        Marcar revisada
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {totalNovedades > 1 && (
            <Pagination page={paginaNovedades + 1} totalPages={totalNovedades} pageSize={POR_PAGINA_NOVEDADES}
                        onPageChange={(p) => cargarNovedades(estadoNovedades, p - 1)} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Historial</CardTitle>
          <CardDescription>Cada archivo subido, quien lo subio y lo que paso.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {historial.importaciones.elementos.length === 0 ? (
            <p className="text-sm text-muted-foreground">Todavia no se ha subido ningun archivo.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Fecha</th>
                    <th className="py-2 pr-3 font-medium">Quien</th>
                    <th className="py-2 pr-3 font-medium">Archivo</th>
                    <th className="py-2 pr-3 font-medium">Tipo</th>
                    <th className="py-2 pr-3 font-medium">Estado</th>
                    <th className="py-2 pr-3 font-medium">Resultado</th>
                    <th className="py-2 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {historial.importaciones.elementos.map((i) => {
                    const res = i.resultado;
                    return (
                      <tr key={i.id} className="border-t border-border align-top">
                        <td className="py-2 pr-3 whitespace-nowrap">{fecha(i.creadaEn)}</td>
                        <td className="py-2 pr-3">{quien(i.confirmadaPor ?? i.creadaPor)}</td>
                        <td className="py-2 pr-3 break-all">{i.archivo ?? "-"}</td>
                        <td className="py-2 pr-3">{i.modo === "CONCILIACION" ? "Conciliacion" : "Sincronizacion"}</td>
                        <td className="py-2 pr-3">{interrumpida(i) ? "Interrumpida" : ESTADOS[i.estado]}</td>
                        <td className="py-2 pr-3 text-xs">
                          {res
                            ? `${i.filasLeidas} filas: ${res.CREADA ?? 0} creados, ${(res.ACTUALIZADA ?? 0) + (res.VINCULADA ?? 0)} vinculados o actualizados, ${res.SIN_CAMBIOS ?? 0} sin cambios, ${(res.FALLIDA ?? 0) + (res.NO_PROCESADA ?? 0)} con error, ${(res.ausenciasNuevas ?? 0) + (res.ausenciasQueSiguen ?? 0)} novedades`
                            : `${i.filasLeidas} filas leidas`}
                        </td>
                        <td className="py-2">
                          <Button size="sm" variant="outline" onClick={() => setActiva(i)}>
                            Ver
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {totalHistorial > 1 && (
            <Pagination page={paginaHistorial + 1} totalPages={totalHistorial} pageSize={POR_PAGINA_HISTORIAL}
                        onPageChange={(p) => cargarHistorial(p - 1)} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
