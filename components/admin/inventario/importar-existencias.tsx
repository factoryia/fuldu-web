"use client";

import { useMemo, useRef, useState } from "react";
import { AlertTriangle, Download, FileSpreadsheet } from "lucide-react";

import {
  aplicarImportacionAction,
  inspeccionarExcelAction,
  revisarImportacionAction,
} from "@/lib/actions/importacion-de-existencias";
import { formatNumero } from "@/lib/format";
import {
  aFechaLocal,
  csvDeProblemas,
  deFechaLocal,
  descargarTexto,
  mapeoDesde,
  nuevaLlave,
  papelesIniciales,
  type PapelElegido,
} from "@/lib/inventario-de-la-tienda";
import { cn } from "@/lib/utils";
import { AdminButton } from "@/components/admin/admin-button";
import { SelectorDeProducto } from "@/components/admin/inventario/selector-de-producto";
import { Alert } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import type { EstructuraDelExcel, FilaImportada, PlanDeImportacion, RegistroDeImportacion } from "@/types";

type Paso = "archivo" | "columnas" | "revision" | "hecho";

const POR_PAGINA = 50;

const MOTIVO: Record<string, string> = {
  SIN_CODIGO: "Sin codigo",
  CODIGO_INVALIDO: "Codigo invalido",
  CODIGO_REPETIDO: "Codigo repetido",
  NO_EXISTE: "Sin producto",
  VARIOS_PRODUCTOS: "Varios productos",
  PRODUCTO_REPETIDO: "Producto repetido",
  OMITIDA_A_MANO: "No se importa",
};

const VIA: Record<string, string> = {
  SKU: "por SKU",
  SKU_SIN_MAYUSCULAS: "por SKU (otras mayusculas)",
  LUCIA: "por codigo de Lucia",
  A_MANO: "elegido a mano",
};

/**
 * Importar existencias desde un Excel (Fase 3 del inventario).
 *
 * 1. El archivo. 2. Que es cada columna: el codigo, el nombre (solo para
 * reconocer la fila) y a que ubicacion va cada columna de cantidades; lo de la
 * ultima vez viene propuesto. 3. La revision: que cambia, que no y por que,
 * con la opcion de elegir a mano el producto de una fila dudosa. Nada se
 * escribe hasta 4. importar, que manda la huella de lo revisado y una llave:
 * si algo cambio entre medio, no se importa nada y se pide revisar otra vez.
 */
export function ImportarExistencias({
  businessId,
  onClose,
  onImportada,
}: {
  businessId: string;
  onClose: () => void;
  onImportada: (r: RegistroDeImportacion) => void;
}) {
  const [paso, setPaso] = useState<Paso>("archivo");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [estructura, setEstructura] = useState<EstructuraDelExcel | null>(null);
  const [papeles, setPapeles] = useState<Record<number, PapelElegido>>({});
  const [foto, setFoto] = useState("");
  const [recientes, setRecientes] = useState(false);
  const [soloPublicados, setSoloPublicados] = useState(false);
  const [asignaciones, setAsignaciones] = useState<Record<number, string | null>>({});
  const [plan, setPlan] = useState<PlanDeImportacion | null>(null);
  const [resultado, setResultado] = useState<RegistroDeImportacion | null>(null);
  const [filtro, setFiltro] = useState<"problemas" | "cambian" | "todas">("problemas");
  const [pagina, setPagina] = useState(0);
  const [eligiendo, setEligiendo] = useState<number | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const llave = useRef(nuevaLlave());

  function formulario(extra: Record<string, string> = {}) {
    const f = new FormData();
    if (archivo) f.append("file", archivo);
    if (estructura) {
      f.append(
        "mapping",
        JSON.stringify(mapeoDesde(papeles, deFechaLocal(foto), recientes, asignaciones, soloPublicados)),
      );
    }
    for (const [k, v] of Object.entries(extra)) f.append(k, v);
    return f;
  }

  async function leer(f: File) {
    setArchivo(f);
    setEnviando(true);
    setError(null);
    const datos = new FormData();
    datos.append("file", f);
    const r = await inspeccionarExcelAction(businessId, datos);
    setEnviando(false);
    if (!r.ok) {
      setError(r);
      return;
    }
    setEstructura(r.valor);
    setPapeles(papelesIniciales(r.valor));
    setFoto(r.valor.fotoSugerida ? aFechaLocal(r.valor.fotoSugerida) : "");
    setPaso("columnas");
  }

  async function revisar(nuevas = asignaciones) {
    setEnviando(true);
    setError(null);
    const f = new FormData();
    if (archivo) f.append("file", archivo);
    f.append("mapping", JSON.stringify(mapeoDesde(papeles, deFechaLocal(foto), recientes, nuevas, soloPublicados)));
    const r = await revisarImportacionAction(businessId, f);
    setEnviando(false);
    if (!r.ok) {
      setError(r);
      return;
    }
    setPlan(r.valor);
    setPagina(0);
    // Otro plan, otra llave: la de antes era para lo revisado antes.
    llave.current = nuevaLlave();
    setPaso("revision");
  }

  async function importar() {
    if (!plan) return;
    setEnviando(true);
    setError(null);
    const r = await aplicarImportacionAction(businessId, formulario({ plan: plan.huella, llave: llave.current }));
    setEnviando(false);
    if (!r.ok) {
      setError(r);
      return;
    }
    setResultado(r.valor);
    setPaso("hecho");
    onImportada(r.valor);
  }

  function asignar(fila: number, productId: string | null | undefined) {
    const nuevas = { ...asignaciones };
    if (productId === undefined) delete nuevas[fila];
    else nuevas[fila] = productId;
    setAsignaciones(nuevas);
    setEligiendo(null);
    void revisar(nuevas);
  }

  const columnas = estructura?.columnas ?? [];
  const codigos = Object.values(papeles).filter((p) => p.papel === "CODE").length;
  const destinos = Object.values(papeles).filter((p) => p.papel === "LOCATION" || p.papel === "GENERAL").length;
  const ubicacionSinElegir = Object.values(papeles).some((p) => p.papel === "LOCATION" && !p.ubicacionId && !p.nueva?.trim());
  const columnasListas = codigos === 1 && destinos > 0 && !ubicacionSinElegir && !!foto;

  const filas = useMemo(() => {
    const todas = plan?.filas ?? [];
    if (filtro === "cambian") return todas.filter((f) => f.estado === "LISTA");
    if (filtro === "problemas") {
      return todas.filter(
        (f) => f.estado === "RECHAZADA" || f.celdas.some((c) => c.estado === "RECHAZADA" || c.estado === "RECIENTE") || f.avisos.length > 0,
      );
    }
    return todas;
  }, [plan, filtro]);
  const visibles = filas.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA);
  const paginas = Math.max(1, Math.ceil(filas.length / POR_PAGINA));

  const pie =
    paso === "columnas" ? (
      <div className="flex justify-between gap-2">
        <AdminButton variant="secondary" onClick={() => setPaso("archivo")} disabled={enviando}>
          Otro archivo
        </AdminButton>
        <AdminButton onClick={() => revisar()} disabled={!columnasListas} loading={enviando}>
          Revisar
        </AdminButton>
      </div>
    ) : paso === "revision" && plan ? (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <AdminButton variant="secondary" onClick={() => setPaso("columnas")} disabled={enviando}>
          Cambiar columnas
        </AdminButton>
        <AdminButton onClick={importar} loading={enviando}>
          {plan.resumen.celdasQueCambian === 0
            ? "Registrar (no cambia nada)"
            : `Importar ${formatNumero(plan.resumen.celdasQueCambian)} cambios en ${formatNumero(plan.resumen.productos)} productos`}
        </AdminButton>
      </div>
    ) : paso === "hecho" ? (
      <div className="flex justify-end">
        <AdminButton onClick={onClose}>Listo</AdminButton>
      </div>
    ) : undefined;

  return (
    <Dialog title="Importar existencias desde Excel" size="full" onClose={onClose} footer={pie}>
      {error && (
        <Alert variant="error" className="mb-4">
          {error.message}
          {(error.code === "PLAN_DISTINTO" || error.code === "STOCK_CAMBIADO") && (
            <button type="button" className="ml-2 font-medium underline" onClick={() => revisar()}>
              Revisar otra vez
            </button>
          )}
        </Alert>
      )}

      {paso === "archivo" && (
        <div className="mx-auto max-w-xl space-y-4 py-6 text-center">
          <FileSpreadsheet className="mx-auto size-8 text-muted-foreground" aria-hidden />
          <p className="text-sm text-muted-foreground">
            El Excel de existencias de tu sistema: una fila por producto y una columna por ubicacion (o una sola
            columna de cantidad). El archivo es una foto: cada celda reemplaza lo que hay en esa ubicacion; una celda
            vacia no cambia nada. Antes de importar veras exactamente que cambia.
          </p>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-primary-solid px-4 py-2 text-sm font-medium text-primary-foreground">
            {enviando ? "Leyendo…" : "Elegir Excel"}
            <input
              type="file"
              accept=".xlsx,.xls"
              className="sr-only"
              aria-label="Excel de existencias"
              disabled={enviando}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void leer(f);
              }}
            />
          </label>
        </div>
      )}

      {paso === "columnas" && estructura && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {estructura.archivo} · hoja {estructura.hoja} · {formatNumero(estructura.filas)} filas. Di que es cada
            columna. El codigo identifica el producto (SKU o codigo de Lucia vinculado); el nombre solo ayuda a
            reconocer la fila. Dos columnas solo van a la misma ubicacion si tu lo eliges.
          </p>
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Columna</TableHeaderCell>
                  <TableHeaderCell>Ejemplos</TableHeaderCell>
                  <TableHeaderCell>Es</TableHeaderCell>
                  <TableHeaderCell>{estructura.conUbicaciones ? "Ubicacion" : ""}</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {columnas.map((c) => {
                  const p = papeles[c.indice] ?? { papel: "IGNORE" };
                  return (
                    <TableRow key={c.indice}>
                      <TableCell className="font-medium">{c.titulo || `Columna ${c.indice + 1}`}</TableCell>
                      <TableCell className="max-w-56 truncate text-xs text-muted-foreground">{c.muestra.join(" · ")}</TableCell>
                      <TableCell>
                        <SelectNative
                          aria-label={`Que es ${c.titulo}`}
                          value={p.papel}
                          onChange={(e) =>
                            setPapeles((ps) => ({
                              ...ps,
                              [c.indice]: {
                                papel: e.target.value as PapelElegido["papel"],
                                ubicacionId: null,
                                nueva: e.target.value === "LOCATION" ? "" : null,
                                tipoNueva: "STORE",
                              },
                            }))
                          }
                        >
                          <option value="IGNORE">No se usa</option>
                          <option value="CODE">Codigo del producto</option>
                          <option value="BARCODE">Codigo de barras (referencia)</option>
                          <option value="NAME">Nombre (referencia)</option>
                          {estructura.conUbicaciones ? (
                            <option value="LOCATION">Cantidad de una ubicacion</option>
                          ) : (
                            <option value="GENERAL">Cantidad (stock general)</option>
                          )}
                        </SelectNative>
                      </TableCell>
                      <TableCell>
                        {p.papel === "LOCATION" && (
                          <div className="flex flex-wrap gap-2">
                            <SelectNative
                              aria-label={`Ubicacion de ${c.titulo}`}
                              value={p.ubicacionId ?? (p.nueva != null ? "__nueva" : "")}
                              onChange={(e) =>
                                setPapeles((ps) => ({
                                  ...ps,
                                  [c.indice]:
                                    e.target.value === "__nueva"
                                      ? { ...p, ubicacionId: null, nueva: c.titulo }
                                      : { ...p, ubicacionId: e.target.value || null, nueva: null },
                                }))
                              }
                            >
                              <option value="">Elige…</option>
                              {estructura.ubicaciones.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.nombre}
                                </option>
                              ))}
                              <option value="__nueva">Crear una ubicacion nueva</option>
                            </SelectNative>
                            {p.nueva != null && !p.ubicacionId && (
                              <>
                                <Input
                                  aria-label={`Nombre de la ubicacion nueva para ${c.titulo}`}
                                  className="w-56"
                                  value={p.nueva}
                                  onChange={(e) => setPapeles((ps) => ({ ...ps, [c.indice]: { ...p, nueva: e.target.value } }))}
                                />
                                <SelectNative
                                  aria-label={`Tipo de la ubicacion nueva para ${c.titulo}`}
                                  className="w-32"
                                  value={p.tipoNueva ?? "STORE"}
                                  onChange={(e) =>
                                    setPapeles((ps) => ({
                                      ...ps,
                                      [c.indice]: { ...p, tipoNueva: e.target.value as PapelElegido["tipoNueva"] },
                                    }))
                                  }
                                >
                                  <option value="STORE">Tienda</option>
                                  <option value="WAREHOUSE">Bodega</option>
                                  <option value="VIRTUAL">Virtual</option>
                                </SelectNative>
                              </>
                            )}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          {codigos !== 1 && <p className="text-xs text-destructive">Elige exactamente una columna de codigo.</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Fecha y hora de la foto"
              htmlFor="imp-foto"
              hint="Cuando se descargo el archivo de tu sistema. Lo que cambie en fuldu despues de esta fecha no se pisa."
            >
              <Input id="imp-foto" type="datetime-local" value={foto} onChange={(e) => setFoto(e.target.value)} />
            </Field>
            <label className="flex items-start gap-2 self-end pb-2 text-sm">
              <Checkbox checked={recientes} onChange={(e) => setRecientes(e.currentTarget.checked)} aria-label="Pisar lo reciente" />
              <span>
                <span className="font-medium">Pisar tambien lo que cambio despues de la foto</span>
                <span className="block text-xs text-muted-foreground">Solo si estas seguro de que el archivo manda.</span>
              </span>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              aria-pressed={soloPublicados}
              onClick={() => setSoloPublicados((v) => !v)}
              className={cn(
                "inline-flex h-9 items-center rounded-full border px-4 text-sm transition-colors",
                soloPublicados
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background hover:bg-muted",
              )}
            >
              Tomar en cuenta los publicados
            </button>
            <span className="text-xs text-muted-foreground">
              {soloPublicados
                ? "Activo: los productos ocultos no se usan para reconocer las filas."
                : "Si un producto oculto tiene el mismo codigo que uno publicado, la fila no entra."}
            </span>
          </div>
          {!estructura.conUbicaciones && (
            <Alert variant="info">
              Tu negocio no lleva el stock por ubicacion: las columnas de cantidad se suman en el stock general de cada
              producto. Para llevarlo por sede, activa las ubicaciones primero.
            </Alert>
          )}
        </div>
      )}

      {paso === "revision" && plan && (
        <div className="space-y-4">
          {plan.avisos.map((a) => (
            <Alert key={a} variant="warning">
              {a}
            </Alert>
          ))}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              { label: "Existencias que cambian", valor: plan.resumen.celdasQueCambian },
              { label: "Productos", valor: plan.resumen.productos },
              { label: "Ya estaban asi", valor: plan.resumen.celdasIguales },
              { label: "Filas que no entran", valor: plan.resumen.rechazadas + plan.resumen.omitidas },
              { label: "Celdas con problema", valor: plan.resumen.celdasRechazadas + plan.resumen.celdasRecientes },
            ].map((c) => (
              <div key={c.label} className="rounded-xl border border-border px-3 py-2">
                <p className="text-xs text-muted-foreground">{c.label}</p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums">{formatNumero(c.valor)}</p>
              </div>
            ))}
          </div>
          {plan.ubicacionesNuevas.length > 0 && (
            <p className="text-sm text-muted-foreground">Se crearan: {plan.ubicacionesNuevas.join(", ")}.</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="radiogroup" aria-label="Que filas ver" className="inline-flex rounded-full border border-border p-0.5">
              {(
                [
                  ["problemas", "Con algo que revisar"],
                  ["cambian", "Las que cambian"],
                  ["todas", "Todas"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={filtro === id}
                  onClick={() => {
                    setFiltro(id);
                    setPagina(0);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium",
                    filtro === id ? "bg-primary-solid text-primary-foreground" : "text-muted-foreground",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <AdminButton
              variant="secondary"
              size="sm"
              onClick={() => descargarTexto("problemas-de-importacion.csv", csvDeProblemas(plan))}
            >
              <Download className="size-3.5" aria-hidden />
              Descargar problemas (CSV)
            </AdminButton>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Fila</TableHeaderCell>
                  <TableHeaderCell>En el archivo</TableHeaderCell>
                  <TableHeaderCell>Producto en fuldu</TableHeaderCell>
                  <TableHeaderCell>Ubicacion: hay → archivo</TableHeaderCell>
                  <TableHeaderCell>Estado</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {visibles.map((f) => (
                  <FilaDeRevision
                    key={f.numero}
                    fila={f}
                    businessId={businessId}
                    asignada={f.numero in asignaciones}
                    eligiendo={eligiendo === f.numero}
                    onEligiendo={() => setEligiendo(eligiendo === f.numero ? null : f.numero)}
                    onAsignar={(id) => asignar(f.numero, id)}
                  />
                ))}
                {visibles.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-6 text-center text-sm text-muted-foreground">
                      Nada que mostrar con este filtro.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {paginas > 1 && (
            <div className="flex items-center justify-end gap-2 text-sm">
              <AdminButton variant="secondary" size="sm" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>
                Anterior
              </AdminButton>
              <span className="tabular-nums text-muted-foreground">
                {pagina + 1} de {paginas}
              </span>
              <AdminButton variant="secondary" size="sm" disabled={pagina >= paginas - 1} onClick={() => setPagina(pagina + 1)}>
                Siguiente
              </AdminButton>
            </div>
          )}
        </div>
      )}

      {paso === "hecho" && resultado && (
        <div className="mx-auto max-w-xl space-y-3 py-6">
          <Alert variant="success" title={resultado.repetida ? "Esa importacion ya estaba registrada" : "Existencias importadas"}>
            {formatNumero(resultado.celdasQueCambian)} existencias cambiadas en {formatNumero(resultado.productos)}{" "}
            productos. {formatNumero(resultado.celdasIguales)} ya estaban asi;{" "}
            {formatNumero(resultado.celdasOmitidas)} se dejaron como estaban (vacias en el archivo o cambiadas en fuldu
            despues de la foto) y {formatNumero(resultado.celdasRechazadas)} tenian un error. Las filas que no entraron
            estan en el reporte.
          </Alert>
          <p className="text-sm text-muted-foreground">
            Cada cambio quedo en el historial de movimientos con esta importacion. Si hace falta, se puede revertir
            desde Importaciones: lo que haya cambiado despues no se toca.
          </p>
        </div>
      )}
    </Dialog>
  );
}

/** Una fila de la revision, con la opcion de elegir su producto a mano. */
function FilaDeRevision({
  fila: f,
  businessId,
  asignada,
  eligiendo,
  onEligiendo,
  onAsignar,
}: {
  fila: FilaImportada;
  businessId: string;
  asignada: boolean;
  eligiendo: boolean;
  onEligiendo: () => void;
  onAsignar: (productId: string | null | undefined) => void;
}) {
  const dudosa = f.estado === "RECHAZADA";
  return (
    <TableRow>
      <TableCell className="tabular-nums text-muted-foreground">{f.numero}</TableCell>
      <TableCell>
        <span className="block font-mono text-xs">{f.codigo ?? "—"}</span>
        <span className="block max-w-56 truncate text-xs text-muted-foreground">{f.nombre ?? ""}</span>
      </TableCell>
      <TableCell>
        {f.productId ? (
          <>
            <span className="block max-w-56 truncate text-sm">{f.producto}</span>
            <span className="text-xs text-muted-foreground">
              {f.sku} {f.via ? `· ${VIA[f.via] ?? f.via}` : ""}
            </span>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
        {(dudosa || asignada) && (
          <div className="mt-1 flex flex-wrap gap-2 text-xs">
            <button type="button" className="font-medium text-primary hover:underline" onClick={onEligiendo}>
              {eligiendo ? "Cancelar" : "Elegir producto"}
            </button>
            {!asignada && (
              <button type="button" className="text-muted-foreground hover:underline" onClick={() => onAsignar(null)}>
                No importar
              </button>
            )}
            {asignada && (
              <button type="button" className="text-muted-foreground hover:underline" onClick={() => onAsignar(undefined)}>
                Quitar mi eleccion
              </button>
            )}
          </div>
        )}
        {eligiendo && (
          <div className="mt-2 w-64">
            {f.candidatos.length > 0 && (
              <ul className="mb-2 space-y-1">
                {f.candidatos.map((c) => (
                  <li key={c.productId}>
                    <button type="button" className="text-left text-xs hover:underline" onClick={() => onAsignar(c.productId)}>
                      {c.titulo} <span className="font-mono text-muted-foreground">{c.sku}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <SelectorDeProducto businessId={businessId} etiqueta="Buscar el producto" onElegir={(p) => onAsignar(p.id)} />
          </div>
        )}
      </TableCell>
      <TableCell>
        <ul className="space-y-0.5 text-xs">
          {f.celdas.map((c) => (
            <li
              key={c.columna}
              className={cn(
                c.estado === "RECHAZADA" && "text-destructive",
                c.estado === "RECIENTE" && "text-amber-700 dark:text-amber-400",
              )}
            >
              <span className="font-medium">{c.ubicacion}</span>:{" "}
              {c.estado === "RECHAZADA" ? (
                c.mensaje
              ) : (
                <>
                  {c.actual == null ? "sin control" : formatNumero(c.actual)} → {c.archivo == null ? "—" : formatNumero(c.archivo)}
                  {c.diferencia != null && c.diferencia !== 0 && (
                    <span className="text-muted-foreground"> ({c.diferencia > 0 ? "+" : ""}{formatNumero(c.diferencia)})</span>
                  )}
                  {c.estado === "RECIENTE" && " · cambio despues de la foto: no se pisa"}
                </>
              )}
            </li>
          ))}
        </ul>
        {f.avisos.map((a) => (
          <p key={a} className="mt-1 flex items-start gap-1 text-xs text-amber-700 dark:text-amber-400">
            <AlertTriangle className="mt-0.5 size-3 shrink-0" aria-hidden />
            {a}
          </p>
        ))}
      </TableCell>
      <TableCell className="text-xs">
        {f.estado === "LISTA" && <span className="font-medium">Cambia</span>}
        {f.estado === "SIN_CAMBIOS" && <span className="text-muted-foreground">Sin cambios</span>}
        {(f.estado === "RECHAZADA" || f.estado === "OMITIDA") && (
          <>
            <span className="font-medium text-destructive">{MOTIVO[f.motivo ?? ""] ?? f.motivo}</span>
            {f.mensaje && <span className="block max-w-64 text-muted-foreground">{f.mensaje}</span>}
          </>
        )}
      </TableCell>
    </TableRow>
  );
}
