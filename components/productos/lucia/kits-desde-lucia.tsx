"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, Upload } from "lucide-react";

import {
  candidatosDeKitsAction,
  confirmarKitsAction,
  descartarKitsAction,
  importacionDeKitsAction,
  previsualizarKitsAction,
} from "@/lib/actions/kits-lucia";
import {
  CLASE_KIT,
  METODO_KIT,
  RESULTADO_KIT,
  llaveDeComponente,
  type CandidatoKit,
  type EleccionesKits,
  type IdentificacionKit,
  type ImportacionKits,
  type KitImportado,
} from "@/lib/kits-lucia";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

/**
 * Productos > Lucia > Kits y combos (V307): subir el reporte "Listado de
 * Combos/Kits", ver que pasaria, elegir a mano lo que no se puede vincular con
 * seguridad y confirmar. La composicion oficial es la de Lucia; aqui no se
 * edita. Un kit que deja de venir no se desactiva ni se oculta.
 */
export function KitsDesdeLucia({
  businessId,
  empresaSugerida,
  historial,
}: {
  businessId: string;
  empresaSugerida: string | null;
  historial: ImportacionKits[];
}) {
  const router = useRouter();
  const [empresa, setEmpresa] = useState(empresaSugerida ?? "");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [importacion, setImportacion] = useState<ImportacionKits | null>(
    historial.find((i) => i.estado === "PREVISTA") ?? null,
  );
  const [elecciones, setElecciones] = useState<EleccionesKits>({ kits: {}, componentes: {} });
  const [error, setError] = useState<string | null>(null);
  const [trabajando, empezar] = useTransition();

  function subir() {
    if (!archivo) return;
    setError(null);
    const datos = new FormData();
    datos.append("file", archivo);
    datos.append("empresa", empresa);
    empezar(async () => {
      const r = await previsualizarKitsAction(businessId, datos);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setImportacion(r.valor);
      setElecciones({ kits: {}, componentes: {} });
    });
  }

  function abrir(id: string) {
    setError(null);
    empezar(async () => {
      const r = await importacionDeKitsAction(businessId, id);
      if (!r.ok) setError(r.message);
      else setImportacion(r.valor);
    });
  }

  function confirmar() {
    if (!importacion) return;
    setError(null);
    empezar(async () => {
      const r = await confirmarKitsAction(businessId, importacion.id, elecciones);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setImportacion(r.valor);
      router.refresh();
    });
  }

  function descartar() {
    if (!importacion) return;
    empezar(async () => {
      const r = await descartarKitsAction(businessId, importacion.id);
      if (!r.ok) setError(r.message);
      else {
        setImportacion(null);
        router.refresh();
      }
    });
  }

  const prevista = importacion?.estado === "PREVISTA";
  const elegidos = Object.keys(elecciones.kits).length + Object.keys(elecciones.componentes).length;

  return (
    <div className="space-y-6">
      {error && <Alert variant="error">{error}</Alert>}

      <Card>
        <CardHeader>
          <CardTitle>Importar kits y combos</CardTitle>
          <CardDescription>
            En Lucia: Catalogo, Reportes, Listado de Combos/Kits, formato Excel. Los productos ya tienen que estar
            vinculados con Lucia (sincronizacion del catalogo general). Primero veras que pasaria; nada cambia hasta
            que confirmes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="font-medium">Empresa en Lucia</span>
              <Input value={empresa} onChange={(e) => setEmpresa(e.target.value)} inputMode="numeric" placeholder="4" />
            </label>
            <label className="space-y-1 text-sm">
              <span className="font-medium">Reporte de kits</span>
              <Input
                type="file"
                accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            Un kit se vincula solo con un codigo unico y su codigo de barras (o, sin codigo de barras util, su nombre).
            Lo ambiguo lo eliges tu. Un kit que deja de venir queda como novedad: no se desactiva ni se oculta. El
            estado que trae el reporte no se usa.
          </p>
          <Button onClick={subir} disabled={trabajando || !archivo}>
            <Upload className="size-4" aria-hidden />
            {trabajando ? "Leyendo..." : "Revisar reporte"}
          </Button>
        </CardContent>
      </Card>

      {importacion && (
        <Card>
          <CardHeader>
            <CardTitle>
              {importacion.archivo ?? "Reporte de kits"}{" "}
              <Badge variant={prevista ? "warning" : importacion.estado === "APLICADA" ? "success" : "neutral"}>
                {prevista ? "Vista previa" : importacion.estado === "APLICADA" ? "Aplicada" : "Descartada"}
              </Badge>
            </CardTitle>
            <CardDescription>
              {importacion.kits} kit(s) en el archivo.{" "}
              {Object.entries(importacion.resumen)
                .filter(([, n]) => n > 0)
                .map(([c, n]) => `${CLASE_KIT[c]?.label ?? (c === "AUSENTES" ? "Ausentes" : c)}: ${n}`)
                .join(" · ")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {importacion.avisos.map((a, i) => (
              <Alert key={i} variant="info">
                {a}
              </Alert>
            ))}
            {importacion.filas.map((k) => (
              <FilaDeKit
                key={k.posicion}
                businessId={businessId}
                empresa={importacion.empresa}
                kit={k}
                editable={prevista}
                elecciones={elecciones}
                setElecciones={setElecciones}
              />
            ))}
            {prevista && (
              <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                <Button onClick={confirmar} disabled={trabajando}>
                  {trabajando ? "Aplicando..." : "Confirmar e importar"}
                </Button>
                <Button variant="outline" onClick={descartar} disabled={trabajando}>
                  Descartar
                </Button>
                <span className="text-xs text-muted-foreground">
                  {elegidos > 0 ? `${elegidos} eleccion(es) a mano. ` : ""}Los kits que no existen en fuldu o quedan
                  ambiguos no se aplican; los incompletos quedan sin vender hasta resolverlos.
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {historial.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Importaciones de kits</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border text-sm">
              {historial.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    {new Date(i.creadaEn).toLocaleString("es-CO")} · {i.archivo ?? "reporte"} · {i.kits} kit(s)
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge variant={i.estado === "APLICADA" ? "success" : i.estado === "PREVISTA" ? "warning" : "neutral"}>
                      {i.estado === "APLICADA" ? "Aplicada" : i.estado === "PREVISTA" ? "Vista previa" : "Descartada"}
                    </Badge>
                    <Button variant="ghost" size="sm" onClick={() => abrir(i.id)} disabled={trabajando}>
                      Ver
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function nombreDe(id: IdentificacionKit) {
  if (id.producto) return `${id.producto.titulo ?? "Producto"}${id.producto.sku ? ` (${id.producto.sku})` : ""}`;
  return null;
}

function FilaDeKit({
  businessId,
  empresa,
  kit,
  editable,
  elecciones,
  setElecciones,
}: {
  businessId: string;
  empresa: string;
  kit: KitImportado;
  editable: boolean;
  elecciones: EleccionesKits;
  setElecciones: (e: EleccionesKits) => void;
}) {
  const clase = CLASE_KIT[kit.clase];
  const kitElegido = elecciones.kits[String(kit.posicion)];
  return (
    <section className="rounded-lg border border-border p-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium">
            {kit.nombre}{" "}
            <span className="text-xs font-normal text-muted-foreground">
              {kit.tipo === "COMBO" ? "Combo" : "Kit"} · {kit.codigo ? `Codigo ${kit.codigo}` : "sin codigo"} · fila{" "}
              {kit.fila}
              {kit.precio ? ` · Lucia $${kit.precio}` : ""}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            {kit.kit.resuelta
              ? `En fuldu: ${nombreDe(kit.kit)} · ${METODO_KIT[kit.kit.metodo] ?? kit.kit.metodo}`
              : kit.kit.detalle}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant={["NUEVO", "SIN_CAMBIOS", "CAMBIA"].includes(kit.clase) ? "success" : "warning"}>
            {clase?.label ?? kit.clase}
          </Badge>
          {kit.resultado && (
            <span className="text-xs text-muted-foreground">{RESULTADO_KIT[kit.resultado] ?? kit.resultado}</span>
          )}
        </div>
      </div>
      {clase && <p className="mt-1 text-xs text-muted-foreground">{clase.ayuda}</p>}
      {kit.detalleDelResultado && <p className="mt-1 text-xs text-destructive">{kit.detalleDelResultado}</p>}

      {editable && !kit.kit.resuelta && kit.clase === "KIT_AMBIGUO" && (
        <Elegir
          businessId={businessId}
          empresa={empresa}
          sugeridos={kit.kit.candidatos}
          elegido={kitElegido}
          onElegir={(lucia) => {
            const kits = { ...elecciones.kits };
            if (lucia == null) delete kits[String(kit.posicion)];
            else kits[String(kit.posicion)] = lucia;
            setElecciones({ ...elecciones, kits });
          }}
          etiqueta="Que producto es este kit"
        />
      )}

      {kit.componentes.length > 0 && (
        <table className="mt-3 w-full text-left text-xs">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 pr-2 font-normal">Cant.</th>
              <th className="py-1 pr-2 font-normal">En el reporte</th>
              <th className="py-1 font-normal">En fuldu</th>
            </tr>
          </thead>
          <tbody>
            {kit.componentes.map((c) => {
              const llave = llaveDeComponente(kit.posicion, c.posicion);
              return (
                <tr key={c.posicion} className="border-t border-border align-top">
                  <td className="py-1.5 pr-2 tabular-nums">{c.cantidad ?? "?"}</td>
                  <td className="py-1.5 pr-2">
                    {c.nombre}
                    <span className="block text-muted-foreground">
                      {[c.codigo ? `Codigo ${c.codigo}` : "sin codigo", c.barras && `Barras ${c.barras}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </td>
                  <td className="py-1.5">
                    {c.identificacion.resuelta ? (
                      <span>
                        {nombreDe(c.identificacion)}
                        <span className="block text-muted-foreground">
                          {METODO_KIT[c.identificacion.metodo]} · Lucia #{c.identificacion.luciaId}
                        </span>
                      </span>
                    ) : (
                      <span className="text-destructive">{c.error ?? c.identificacion.detalle}</span>
                    )}
                    {editable && !c.identificacion.resuelta && !c.error && (
                      <Elegir
                        businessId={businessId}
                        empresa={empresa}
                        sugeridos={c.identificacion.candidatos}
                        elegido={elecciones.componentes[llave]}
                        onElegir={(lucia) => {
                          const componentes = { ...elecciones.componentes };
                          if (lucia == null) delete componentes[llave];
                          else componentes[llave] = lucia;
                          setElecciones({ ...elecciones, componentes });
                        }}
                        etiqueta="Que producto es"
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {kit.cambios.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-xs text-muted-foreground">
          {kit.cambios.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      )}
      {kit.avisos.length > 0 && (
        <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
          {kit.avisos.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Elegir a mano un producto vinculado con Lucia: entre los candidatos que dio
 * la conciliacion o buscando por codigo, codigo de barras, nombre o id. Solo
 * se ofrecen productos que ya estan vinculados: nunca se crea uno.
 */
function Elegir({
  businessId,
  empresa,
  sugeridos,
  elegido,
  onElegir,
  etiqueta,
}: {
  businessId: string;
  empresa: string;
  sugeridos: CandidatoKit[];
  elegido: number | undefined;
  onElegir: (luciaId: number | null) => void;
  etiqueta: string;
}) {
  const [texto, setTexto] = useState("");
  const [encontrados, setEncontrados] = useState<CandidatoKit[]>([]);
  const [buscando, empezar] = useTransition();
  const opciones = [...sugeridos, ...encontrados.filter((e) => !sugeridos.some((s) => s.luciaId === e.luciaId))]
    .filter((c) => c.productoId);

  function buscar() {
    empezar(async () => {
      const r = await candidatosDeKitsAction(businessId, empresa, texto);
      if (r.ok) setEncontrados(r.valor);
    });
  }

  return (
    <div className="mt-2 space-y-1.5 rounded-md bg-muted/40 p-2">
      <p className="text-[11px] font-medium text-muted-foreground">{etiqueta}</p>
      <div className="flex gap-1.5">
        <Input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Codigo, codigo de barras, nombre o id de Lucia"
          className="h-8 text-xs"
        />
        <Button variant="outline" size="sm" onClick={buscar} disabled={buscando || texto.trim().length < 2}>
          <Search className="size-3.5" aria-hidden />
        </Button>
      </div>
      {opciones.length > 0 && (
        <ul className="space-y-1">
          {opciones.map((c) => (
            <li key={c.luciaId}>
              <label className="flex cursor-pointer items-start gap-2">
                <input
                  type="radio"
                  checked={elegido === c.luciaId}
                  onChange={() => onElegir(c.luciaId)}
                  className="mt-0.5"
                />
                <span>
                  {c.nombre ?? c.producto?.titulo}
                  <span className="block text-muted-foreground">
                    Lucia #{c.luciaId}
                    {c.codigo ? ` · Codigo ${c.codigo}` : ""}
                    {c.barras ? ` · Barras ${c.barras}` : ""}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {elegido != null && (
        <button type="button" onClick={() => onElegir(null)} className="text-[11px] text-primary hover:underline">
          Quitar la eleccion
        </button>
      )}
    </div>
  );
}
