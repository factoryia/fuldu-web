"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import {
  ausentesLuciaAction,
  confirmarLuciaAction,
  descartarLuciaAction,
  filasLuciaAction,
  importacionLuciaAction,
} from "@/lib/actions/catalogo-lucia";
import {
  CLASES,
  CREAR,
  ESTADOS,
  RESULTADOS,
  decisionesDe,
  elegidosRepetidos,
  interrumpida,
  pestanas,
  seleccionInicial,
  type AusenteLucia,
  type FilaLucia,
  type ImportacionLucia,
  type PaginaLucia,
  type ResultadoLucia,
  type SeleccionLucia,
} from "@/lib/catalogo-lucia";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Spinner } from "@/components/ui/spinner";
import { Tabs } from "@/components/ui/tabs";
import { FilaDeLucia } from "@/components/productos/lucia/fila-de-lucia";

const POR_PAGINA = 25;
const AUSENTES = "AUSENTES";

/** Una cifra del resumen. */
function Cifra({ titulo, valor, tono }: { titulo: string; valor: number; tono?: "warning" | "danger" }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-xs text-muted-foreground">{titulo}</p>
      <p
        className={
          tono === "warning" ? "text-lg font-semibold text-[var(--warning)]"
            : tono === "danger" ? "text-lg font-semibold text-destructive" : "text-lg font-semibold"
        }
      >
        {valor.toLocaleString("es-CO")}
      </p>
    </div>
  );
}

/**
 * Una importacion de Lucia: la vista previa con las decisiones, el avance
 * mientras se aplica y el resultado. Las filas se piden por pestana y pagina.
 */
export function VistaDeImportacion({
  businessId,
  inicial,
  puedeCambiarCostos,
  usuarios,
  onCerrar,
}: {
  businessId: string;
  inicial: ImportacionLucia;
  puedeCambiarCostos: boolean;
  usuarios?: Record<string, string>;
  onCerrar: () => void;
}) {
  const [imp, setImp] = useState(inicial);
  const previa = imp.estado === "PREVISTA";
  const aplicando = imp.estado === "APLICANDO" && !interrumpida(imp);

  const tabsPrevia = pestanas(imp.resumen);
  const tabsResultado = Object.entries(imp.resultado ?? {})
    .filter(([clave, n]) => n > 0 && clave in RESULTADOS)
    .map(([clave, n]) => ({ id: clave, label: `${RESULTADOS[clave as ResultadoLucia].texto} (${n})` }));
  const tabs = imp.estado === "APLICADA"
    ? tabsResultado
    : [
        ...tabsPrevia.map((p) => ({ id: p.clase, label: `${CLASES[p.clase].corto} (${p.cuantas})` })),
        ...((imp.resumen.ausentes ?? 0) > 0 ? [{ id: AUSENTES, label: `No aparecen (${imp.resumen.ausentes})` }] : []),
      ];
  const [pestana, setPestana] = useState<string>(tabs[0]?.id ?? "");
  const pestanaActual = tabs.some((t) => t.id === pestana) ? pestana : (tabs[0]?.id ?? "");
  const [pagina, setPagina] = useState(0);
  const clave = `${imp.id}|${imp.estado}|${pestanaActual}|${pagina}`;
  const [filas, setFilas] = useState<{ clave: string; pagina: PaginaLucia<FilaLucia> | null; error?: string } | null>(null);
  const [ausentes, setAusentes] = useState<{ id: string; lista: AusenteLucia[] } | null>(null);
  const [seleccion, setSeleccion] = useState<SeleccionLucia>(() => seleccionInicial(inicial.modo));
  const [error, setError] = useState<string | null>(null);
  const [trabajando, startTrabajo] = useTransition();

  // Las filas de la pestana y la pagina que se ven.
  useEffect(() => {
    if (!pestanaActual || pestanaActual === AUSENTES || imp.estado === "APLICANDO") return;
    let vivo = true;
    const filtro = imp.estado === "APLICADA"
      ? { resultado: pestanaActual, page: pagina, size: POR_PAGINA }
      : { clase: pestanaActual, page: pagina, size: POR_PAGINA };
    filasLuciaAction(businessId, imp.id, filtro).then((r) => {
      if (!vivo) return;
      setFilas(r.ok ? { clave, pagina: r.valor } : { clave, pagina: null, error: r.message });
    });
    return () => {
      vivo = false;
    };
  }, [businessId, imp.id, imp.estado, pestanaActual, pagina, clave]);

  // Los vinculados que el archivo no trae.
  useEffect(() => {
    if (pestanaActual !== AUSENTES) return;
    let vivo = true;
    ausentesLuciaAction(businessId, imp.id).then((r) => {
      if (vivo && r.ok) setAusentes({ id: imp.id, lista: r.valor });
    });
    return () => {
      vivo = false;
    };
  }, [businessId, imp.id, pestanaActual]);

  // Mientras se aplica en el servidor, se pregunta cada dos segundos.
  useEffect(() => {
    if (!aplicando) return;
    const t = setInterval(() => {
      importacionLuciaAction(businessId, imp.id).then((r) => {
        if (r.ok) setImp(r.valor);
      });
    }, 2000);
    return () => clearInterval(t);
  }, [aplicando, businessId, imp.id]);

  const cargando = !filas || filas.clave !== clave;
  const totalPaginas = filas?.pagina ? Math.max(1, Math.ceil(filas.pagina.total / POR_PAGINA)) : 1;

  const estimado = useMemo(() => {
    const r = imp.resumen;
    const seguras = (r.SEGURA_CODIGO ?? 0) + (r.SEGURA_CODIGO_BARRAS ?? 0);
    const aMano = [...seleccion.revision.values()].filter((v) => v !== CREAR).length;
    const crearRevision = [...seleccion.revision.values()].filter((v) => v === CREAR).length;
    return {
      vincular: (seleccion.aprobarSeguras ? Math.max(0, seguras - seleccion.noAprobar.size) : 0) + aMano,
      crear: imp.modo === "SINCRONIZACION"
        ? (seleccion.crearNuevos ? Math.max(0, (r.aCrear ?? 0) - seleccion.noCrear.size) : 0) + crearRevision
        : 0,
      actualizar: r.conCambios ?? 0,
    };
  }, [imp.resumen, imp.modo, seleccion]);

  function cambiar(f: (s: SeleccionLucia) => SeleccionLucia) {
    setSeleccion((s) => f(s));
  }

  function alternar(conjunto: Set<number>, fila: number, dentro: boolean) {
    const copia = new Set(conjunto);
    if (dentro) copia.add(fila);
    else copia.delete(fila);
    return copia;
  }

  function confirmar() {
    const repetidos = elegidosRepetidos(seleccion);
    if (repetidos.length > 0) {
      setError("Elegiste el mismo producto de fuldu para dos filas de Lucia. Un producto se vincula con uno solo.");
      return;
    }
    startTrabajo(async () => {
      setError(null);
      const r = await confirmarLuciaAction(businessId, imp.id, decisionesDe(seleccion, imp.modo));
      if (!r.ok) setError(r.message);
      else setImp(r.valor);
    });
  }

  function descartar() {
    startTrabajo(async () => {
      const r = await descartarLuciaAction(businessId, imp.id);
      if (!r.ok) setError(r.message);
      else onCerrar();
    });
  }

  const r = imp.resumen;
  const quien = (id: string | null) => (id && usuarios?.[id]) || null;

  return (
    <section className="space-y-5" aria-label="Importacion de Lucia">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">
            {imp.modo === "CONCILIACION" ? "Conciliacion inicial" : "Sincronizacion"} · {imp.archivo ?? "archivo"}
          </h2>
          <p className="text-xs text-muted-foreground">
            Empresa de Lucia {imp.empresa} · {new Date(imp.creadaEn).toLocaleString("es-CO")}
            {quien(imp.creadaPor) && ` · subido por ${quien(imp.creadaPor)}`}
            {quien(imp.confirmadaPor) && ` · confirmado por ${quien(imp.confirmadaPor)}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={imp.estado === "APLICADA" ? "success" : imp.estado === "DESCARTADA" ? "neutral" : "warning"}>
            {interrumpida(imp) ? "Interrumpida" : ESTADOS[imp.estado]}
          </Badge>
          <Button variant="outline" size="sm" onClick={onCerrar}>
            Cerrar
          </Button>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}
      {imp.error && <Alert variant="error" title="La aplicacion se detuvo">{imp.error}</Alert>}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Cifra titulo="Filas leidas" valor={r.leidas ?? imp.filasLeidas} />
        <Cifra titulo="Validas" valor={r.validas ?? 0} />
        <Cifra titulo="Con errores" valor={r.invalidas ?? 0} tono={(r.invalidas ?? 0) > 0 ? "danger" : undefined} />
        <Cifra titulo="Vacias" valor={r.vacias ?? 0} />
        <Cifra titulo="Ya vinculados" valor={r.YA_VINCULADA ?? 0} />
        <Cifra titulo="Con cambios" valor={r.conCambios ?? 0} />
        <Cifra titulo="Sin cambios" valor={r.sinCambios ?? 0} />
        <Cifra titulo="Seguras" valor={(r.SEGURA_CODIGO ?? 0) + (r.SEGURA_CODIGO_BARRAS ?? 0)} />
        <Cifra titulo="Para revisar" valor={r.REVISION ?? 0} tono={(r.REVISION ?? 0) > 0 ? "warning" : undefined} />
        <Cifra titulo="Sin coincidencia" valor={r.SIN_COINCIDENCIA ?? 0} />
        <Cifra titulo="Datos sospechosos" valor={r.sospechosas ?? 0} tono={(r.sospechosas ?? 0) > 0 ? "warning" : undefined} />
        <Cifra titulo="No aparecen" valor={r.ausentes ?? 0} tono={(r.ausentes ?? 0) > 0 ? "warning" : undefined} />
      </div>

      {previa && (
        <div className="space-y-2">
          {(r.otrasEmpresas ?? 0) > 0 && (
            <Alert variant="warning">
              Este negocio ya tiene productos vinculados con otra empresa de Lucia. Revisa que la empresa {imp.empresa} sea
              la correcta: con otra empresa, los mismos ids serian productos distintos.
            </Alert>
          )}
          {!puedeCambiarCostos && (
            <Alert variant="info">Tu paquete no te deja cambiar costos: los costos de Lucia no se comparan ni se aplican.</Alert>
          )}
          {(r.ausentes ?? 0) > 0 && (
            <Alert variant="info">
              {r.ausentes} productos vinculados no vienen en este archivo. No se desactivan ni se borran: al confirmar
              quedan como novedades para revisar.
            </Alert>
          )}
          {(r.sinCodigoParaFacturar ?? 0) > 0 && (
            <Alert variant="warning">
              {r.sinCodigoParaFacturar} productos no tienen en Lucia un codigo unico (vacio o repetido). Lucia factura
              por codigo: un pedido con ellos no se registrara alla hasta que les pongan un codigo unico y se vuelva a
              sincronizar.
            </Alert>
          )}
          {imp.modo === "CONCILIACION" && (r.SIN_COINCIDENCIA ?? 0) > 0 && (
            <Alert variant="info">
              La conciliacion inicial no crea productos: los {r.SIN_COINCIDENCIA} sin coincidencia se crean despues, en una
              sincronizacion.
            </Alert>
          )}
        </div>
      )}

      {aplicando && (
        <Alert variant="info">
          <span className="inline-flex items-center gap-2">
            <Spinner /> Aplicando en el servidor. Puedes dejar esta pagina: sigue sola.
          </span>
        </Alert>
      )}
      {interrumpida(imp) && (
        <Alert variant="warning" title="Se interrumpio">
          Se detuvo antes de terminar. Al retomarla se aplican solo las filas que faltaron, con las mismas decisiones.
          <div className="mt-2">
            <Button size="sm" onClick={confirmar} disabled={trabajando}>
              Retomar
            </Button>
          </div>
        </Alert>
      )}
      {imp.estado === "APLICADA" && imp.resultado && (
        <Alert variant="success" title="Listo">
          {imp.resultado.VINCULADA ?? 0} vinculados, {imp.resultado.ACTUALIZADA ?? 0} actualizados,{" "}
          {imp.resultado.CREADA ?? 0} creados (sin publicar), {imp.resultado.SIN_CAMBIOS ?? 0} sin cambios,{" "}
          {imp.resultado.PENDIENTE_REVISION ?? 0} pendientes de revision, {imp.resultado.FALLIDA ?? 0} con fallo.{" "}
          {(imp.resultado.ausenciasNuevas ?? 0) + (imp.resultado.ausenciasQueSiguen ?? 0)} no aparecieron.
        </Alert>
      )}

      {previa && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 rounded-lg border border-border p-3 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={seleccion.aprobarSeguras}
              onChange={(e) => cambiar((s) => ({ ...s, aprobarSeguras: e.target.checked }))}
            />
            Vincular las coincidencias seguras (salvo las que desmarques)
          </label>
          {imp.modo === "SINCRONIZACION" && (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={seleccion.crearNuevos}
                onChange={(e) => cambiar((s) => ({ ...s, crearNuevos: e.target.checked }))}
              />
              Crear los productos sin coincidencia (sin publicar)
            </label>
          )}
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={seleccion.aceptarTodas}
              onChange={(e) => cambiar((s) => ({ ...s, aceptarTodas: e.target.checked }))}
            />
            Aceptar todas las advertencias
          </label>
        </div>
      )}

      {tabs.length > 0 && !aplicando && (
        <Tabs
          tabs={tabs}
          active={pestanaActual}
          onChange={(id) => {
            setPestana(id);
            setPagina(0);
          }}
        />
      )}

      {!aplicando && pestanaActual === AUSENTES && (
        <div className="space-y-1 text-sm">
          {!ausentes || ausentes.id !== imp.id ? (
            <Spinner />
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {ausentes.lista.map((a) => (
                <li key={a.luciaId} className="p-3">
                  <p className="font-medium">{a.titulo ?? a.nombre ?? "(producto borrado en fuldu)"}</p>
                  <p className="text-xs text-muted-foreground">
                    Id de Lucia {a.luciaId} · ultimo codigo {a.codigo ?? "-"} · SKU en fuldu {a.sku ?? "-"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!aplicando && pestanaActual && pestanaActual !== AUSENTES && (
        <div className="space-y-3">
          {cargando ? (
            <div className="flex justify-center py-6">
              <Spinner />
            </div>
          ) : filas?.error ? (
            <Alert variant="error">{filas.error}</Alert>
          ) : (
            <>
              {filas?.pagina?.elementos.map((f) => (
                <FilaDeLucia
                  key={f.numero}
                  fila={f}
                  modo={imp.modo}
                  decision={
                    previa
                      ? {
                          aprobada: seleccion.aprobarSeguras && !seleccion.noAprobar.has(f.numero),
                          onAprobar: (v) =>
                            cambiar((s) => ({
                              ...s,
                              aprobarSeguras: s.aprobarSeguras || v,
                              noAprobar: alternar(s.noAprobar, f.numero, !v),
                            })),
                          eleccion: seleccion.revision.get(f.numero),
                          onElegir: (v) =>
                            cambiar((s) => {
                              const revision = new Map(s.revision);
                              if (v === undefined) revision.delete(f.numero);
                              else revision.set(f.numero, v);
                              return { ...s, revision };
                            }),
                          crear: seleccion.crearNuevos && !seleccion.noCrear.has(f.numero),
                          onCrear: (v) =>
                            cambiar((s) => ({
                              ...s,
                              crearNuevos: s.crearNuevos || v,
                              noCrear: alternar(s.noCrear, f.numero, !v),
                            })),
                          aceptada: seleccion.aceptarTodas || seleccion.aceptar.has(f.numero),
                          onAceptar: (v) => cambiar((s) => ({ ...s, aceptar: alternar(s.aceptar, f.numero, v) })),
                        }
                      : undefined
                  }
                />
              ))}
              {totalPaginas > 1 && (
                <Pagination page={pagina + 1} totalPages={totalPaginas} pageSize={POR_PAGINA}
                            onPageChange={(p) => setPagina(p - 1)} />
              )}
            </>
          )}
        </div>
      )}

      {previa && (
        <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background py-3">
          <p className="text-sm text-muted-foreground">
            Al confirmar: {estimado.vincular} se vinculan, {estimado.crear} se crean sin publicar y hasta{" "}
            {estimado.actualizar} cambian datos. Lo pendiente de revision no se toca.
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={descartar} disabled={trabajando}>
              Descartar
            </Button>
            <Button onClick={confirmar} disabled={trabajando}>
              {trabajando ? "Confirmando..." : "Confirmar"}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
