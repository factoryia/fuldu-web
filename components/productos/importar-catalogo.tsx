"use client";

import { useEffect, useRef, useState } from "react";
import { Download, AlertTriangle } from "lucide-react";

import { confirmarImportacionAction, revisarImportacionAction } from "@/lib/actions/productos";
import { formatCop } from "@/lib/format";
import {
  ESTADO_DE_FILA,
  claveDe,
  decidida,
  decisionDe,
  filasParaDecidir,
  llaveNueva,
  type Calculo,
  type DecisionLocal,
} from "@/lib/importacion-con-revision";
import { ESTADO_DE_PROMOCION } from "@/lib/promocion-ante-precio";
import { cambiosDe, promocionDe, type Cambios } from "@/lib/promocion-editable";
import { FilaParaDecidir } from "@/components/productos/fila-para-decidir";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import type {
  AccionDePromocion,
  ConfirmacionDeImportacion,
  FilaDeImportacion,
  RevisionDeImportacion,
} from "@/types";

type Etapa = "elegir" | "revisar" | "resultado";

const SIN_CAMBIOS: Cambios = { tipo: "PORCENTAJE", valor: "", minima: "", desde: "", hasta: "", acepto: false };

function nuevaDecision(f: FilaDeImportacion): DecisionLocal {
  return {
    aplicar: null,
    promocion: null,
    cambios: f.current?.promotion ? cambiosDe(f.current.promotion) : SIN_CAMBIOS,
    calculo: null,
  };
}

/**
 * Al volver a revisar el archivo, una decision sigue valiendo si la fila
 * apunta al mismo producto en el mismo estado (misma huella); si no, se
 * empieza de nuevo esa fila.
 */
function conservar(
  antes: Record<number, DecisionLocal>,
  filasAntes: FilaDeImportacion[],
  filas: FilaDeImportacion[],
): Record<number, DecisionLocal> {
  const despues: Record<number, DecisionLocal> = {};
  for (const f of filasParaDecidir(filas)) {
    const vieja = filasAntes.find((v) => v.row === f.row);
    const sigue = vieja && vieja.productId === f.productId && vieja.fingerprint === f.fingerprint;
    despues[f.row] = sigue && antes[f.row] ? antes[f.row]! : nuevaDecision(f);
  }
  return despues;
}

/**
 * Carga masiva del catalogo desde un CSV, con revision (F6).
 *
 * Primero se revisa el archivo sin guardar nada: que entra solo, que no
 * puede entrar y que cambia el precio de un producto con promocion. Esas
 * filas esperan una decision por producto -aplicar el precio o rechazarlo y,
 * si el precio invalida la promocion, modificarla o quitarla-, y cada
 * resolucion se simula en el servidor. Al confirmar, el servidor vuelve a
 * validar cada fila contra lo guardado en ese momento.
 *
 * Dos cosas se dicen ANTES de subir: que volver a subirlo corrige en vez de
 * duplicar, y que una fila mala no tumba el resto.
 */
export function ImportarCatalogo({
  businessId,
  onClose,
}: {
  businessId: string;
  onClose: () => void;
}) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [etapa, setEtapa] = useState<Etapa>("elegir");
  const [revision, setRevision] = useState<RevisionDeImportacion | null>(null);
  const [decisiones, setDecisiones] = useState<Record<number, DecisionLocal>>({});
  const [resultado, setResultado] = useState<ConfirmacionDeImportacion | null>(null);
  const [error, setError] = useState<{ texto: string; code?: string } | null>(null);
  const [ocupado, setOcupado] = useState<"revisando" | "confirmando" | null>(null);
  // Segundos que faltan para poder volver a confirmar, cuando otra peticion
  // tiene la confirmacion (Retry-After de CONFIRMACION_EN_CURSO, F9). No se
  // reintenta solo: se espera y quien importa pulsa de nuevo, con la misma llave.
  const [restante, setRestante] = useState(0);
  useEffect(() => {
    if (restante <= 0) return;
    const t = setTimeout(() => setRestante((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [restante]);
  // Lo que corre fuera del render: la llave de la ultima confirmacion (la
  // misma para reintentar lo mismo), un cerrojo contra el doble clic y, por
  // fila, la ultima simulacion pedida.
  const envio = useRef<{ carga: string; llave: string } | null>(null);
  const enCurso = useRef(false);
  const pedidos = useRef<Record<number, number>>({});

  const paraDecidir = revision ? filasParaDecidir(revision.rows) : [];
  const faltan = paraDecidir.filter((f) => !decidida(f, decisiones[f.row])).length;

  function elegirArchivo(f: File | null) {
    setArchivo(f);
    setRevision(null);
    setDecisiones({});
    setResultado(null);
    setError(null);
    setEtapa("elegir");
    envio.current = null;
  }

  async function revisar() {
    if (!archivo || enCurso.current) return;
    enCurso.current = true;
    setOcupado("revisando");
    setError(null);
    const fd = new FormData();
    fd.append("file", archivo);
    const r = await revisarImportacionAction(businessId, fd);
    enCurso.current = false;
    setOcupado(null);
    if (!r.ok) {
      setError({ texto: r.error, code: r.code });
      return;
    }
    setDecisiones((antes) => conservar(antes, revision?.rows ?? [], r.revision.rows));
    setRevision(r.revision);
    setResultado(null);
    setEtapa("revisar");
  }

  function cambiarFila(row: number, cambio: (d: DecisionLocal) => DecisionLocal) {
    setDecisiones((ds) => (ds[row] ? { ...ds, [row]: cambio(ds[row]!) } : ds));
  }

  function fijarCalculo(row: number, calculo: Calculo) {
    cambiarFila(row, (d) => ({ ...d, calculo }));
  }

  /** La resolucion de una fila, simulada en el servidor con esa sola fila. */
  async function simular(f: FilaDeImportacion, d: DecisionLocal) {
    if (!archivo) return;
    const para = claveDe(d);
    if (d.promocion === "SET" && f.current?.promotion) {
      const leida = promocionDe(f.current.promotion, d.cambios, null);
      if (typeof leida === "string") {
        fijarCalculo(f.row, { para, estado: "error", error: leida });
        return;
      }
    }
    const decision = decisionDe(f, d, { paraSimular: true });
    if (!decision) return;
    const n = (pedidos.current[f.row] ?? 0) + 1;
    pedidos.current[f.row] = n;
    fijarCalculo(f.row, { para, estado: "calculando" });
    const fd = new FormData();
    fd.append("file", archivo);
    fd.append("decisions", JSON.stringify([decision]));
    fd.append("rows", String(f.row));
    const r = await revisarImportacionAction(businessId, fd);
    if (pedidos.current[f.row] !== n) return;
    if (!r.ok) {
      fijarCalculo(f.row, { para, estado: "error", error: r.error, code: r.code });
      return;
    }
    const fila = r.revision.rows.find((x) => x.row === f.row);
    fijarCalculo(
      f.row,
      fila ? { para, estado: "listo", fila } : { para, estado: "error", error: "La fila ya no esta en el archivo." },
    );
  }

  function aplicar(f: FilaDeImportacion, valor: boolean) {
    cambiarFila(f.row, (d) => ({ ...d, aplicar: valor }));
  }

  function resolver(f: FilaDeImportacion, accion: AccionDePromocion) {
    const d = decisiones[f.row];
    if (!d) return;
    const nueva: DecisionLocal = { ...d, promocion: accion };
    cambiarFila(f.row, () => nueva);
    // Quitar no tiene nada que escribir: se calcula ya. Modificar espera a "Previsualizar".
    if (accion === "REMOVE") void simular(f, nueva);
  }

  async function confirmar() {
    if (!archivo || !revision || faltan > 0 || enCurso.current || restante > 0) return;
    const lista = paraDecidir.map((f) => decisionDe(f, decisiones[f.row]!, { paraSimular: false }));
    if (lista.some((d) => d === null)) {
      setError({ texto: "Revisa las decisiones: alguna no se pudo leer." });
      return;
    }
    const decisionesJson = JSON.stringify(lista);
    const carga = `${revision.revision}|${decisionesJson}`;
    // Reintentar lo mismo usa la misma llave: el servidor no lo aplica dos veces.
    if (envio.current?.carga !== carga) envio.current = { carga, llave: llaveNueva() };
    enCurso.current = true;
    setOcupado("confirmando");
    setError(null);
    const fd = new FormData();
    fd.append("file", archivo);
    fd.append("revision", revision.revision);
    fd.append("decisions", decisionesJson);
    fd.append("confirmationKey", envio.current.llave);
    const r = await confirmarImportacionAction(businessId, fd);
    enCurso.current = false;
    setOcupado(null);
    if (!r.ok) {
      // Sin respuesta no se sabe si se alcanzo a aplicar; confirmar otra vez
      // usa la misma llave, asi que no lo repite. CONFIRMACION_EN_CURSO ya lo
      // dice en su mensaje (otra peticion la esta aplicando).
      const reintentable =
        r.code !== "ARCHIVO_DISTINTO" && r.code !== "CONFIRMATION_KEY_REUSED" && r.code !== "CONFIRMACION_EN_CURSO";
      setError({
        texto: reintentable
          ? `${r.error.replace(/\.$/, "")}. Puedes volver a confirmar: si ya se habia aplicado, no se repite.`
          : r.error,
        code: r.code,
      });
      if (r.code === "CONFIRMACION_EN_CURSO") setRestante(Math.max(1, r.retryAfter ?? 5));
      return;
    }
    setResultado(r.resultado);
    setEtapa("resultado");
  }

  const listas = revision?.rows.filter((f) => f.kind === "LISTA") ?? [];
  const rechazadas = revision?.rows.filter((f) => f.kind === "RECHAZADA") ?? [];
  const crear = listas.filter((f) => f.operation === "CREAR").length;

  return (
    <Dialog
      title="Importar productos"
      description="Sube un archivo CSV con tu catalogo. Si ya subiste uno antes, este CORRIGE los que coincidan por codigo en vez de duplicarlos. Antes de guardar nada te mostramos que va a cambiar."
      onClose={() => {
        if (ocupado !== "confirmando") onClose();
      }}
      size={etapa === "elegir" ? "lg" : "xl"}
    >
      <div className="space-y-4">
        {etapa === "elegir" && (
          <>
            <a
              href={`/api/productos/plantilla?businessId=${businessId}`}
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <Download className="size-4" aria-hidden />
              Descargar la plantilla
            </a>
            <Field
              label="El archivo"
              htmlFor="file"
              hint="Columnas: codigo, nombre, descripcion, precio (en pesos), precio_oferta, categoria, disponible, imagen (URL de la foto), stock, marca, unidad, atributos. Hasta unos 100 productos con foto por archivo."
            >
              <input
                name="file"
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => elegirArchivo(e.target.files?.[0] ?? null)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm"
              />
            </Field>
          </>
        )}

        {error && (
          <Alert variant="error">
            {error.texto}
            {error.code === "ARCHIVO_DISTINTO" && " Pulsa Revisar de nuevo."}
          </Alert>
        )}

        {etapa === "revisar" && revision && (
          <div className="space-y-4">
            <Alert variant={paraDecidir.length > 0 || rechazadas.length > 0 ? "info" : "success"}>
              {listas.length === 1 ? "1 entra sola" : `${listas.length} entran solas`} ({crear}{" "}
              {crear === 1 ? "nuevo" : "nuevos"}, {listas.length - crear} {listas.length - crear === 1 ? "cambio" : "cambios"}) ·{" "}
              {paraDecidir.length} {paraDecidir.length === 1 ? "pide" : "piden"} tu decision · {rechazadas.length}{" "}
              {rechazadas.length === 1 ? "no puede entrar" : "no pueden entrar"}
            </Alert>
            <p className="text-xs text-muted-foreground">
              Todavia no se ha guardado nada. Los precios de esta revision son un calculo previo: al confirmar, mezzi
              vuelve a validar cada fila con lo que este guardado en ese momento.
            </p>

            {rechazadas.length > 0 && (
              <div className="rounded-lg border border-border bg-card p-3">
                <p className="flex items-center gap-1.5 text-sm font-medium">
                  <AlertTriangle className="size-4 text-muted-foreground" aria-hidden />
                  Estas filas no pueden entrar
                </p>
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {rechazadas.map((f) => (
                    <li key={f.row}>
                      Fila {f.row}: {f.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {listas.length > 0 && (
              <details className="rounded-lg border border-border px-3 py-2 text-sm">
                <summary className="cursor-pointer">
                  {listas.length === 1 ? "Ver la que entra sola" : `Ver las ${listas.length} que entran solas`}
                </summary>
                <ul className="mt-2 space-y-1 text-muted-foreground">
                  {listas.map((f) => (
                    <li key={f.row}>
                      Fila {f.row} · {f.title}: {f.operation === "CREAR" ? "se crea" : "se actualiza"}
                      {f.priceCents != null && ` a ${formatCop(f.priceCents)}`}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {paraDecidir.length > 0 && (
              <div className="space-y-3">
                <p className="text-sm font-medium">Cambian el precio de un producto con promocion</p>
                {paraDecidir.map((f) => (
                  <FilaParaDecidir
                    key={f.row}
                    fila={f}
                    decision={decisiones[f.row] ?? nuevaDecision(f)}
                    onAplicar={(v) => aplicar(f, v)}
                    onResolver={(a) => resolver(f, a)}
                    onCambiar={(parcial) => cambiarFila(f.row, (d) => ({ ...d, cambios: { ...d.cambios, ...parcial } }))}
                    onPrevisualizar={() => {
                      const d = decisiones[f.row];
                      if (d) void simular(f, d);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {etapa === "resultado" && resultado && <Resultado r={resultado} />}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          {etapa === "revisar" && faltan > 0 && (
            <span className="mr-auto text-xs text-muted-foreground">
              {faltan === 1 ? "Falta 1 decision" : `Faltan ${faltan} decisiones`}
            </span>
          )}
          <Button type="button" variant="ghost" onClick={onClose} disabled={ocupado === "confirmando"}>
            {etapa === "resultado" ? "Cerrar" : "Cancelar"}
          </Button>
          {etapa === "elegir" && (
            <Button type="button" disabled={!archivo || ocupado !== null} onClick={() => void revisar()}>
              {ocupado === "revisando" ? "Revisando..." : "Revisar archivo"}
            </Button>
          )}
          {etapa === "revisar" && (
            <>
              {error?.code === "ARCHIVO_DISTINTO" && (
                <Button type="button" variant="outline" disabled={ocupado !== null} onClick={() => void revisar()}>
                  Revisar de nuevo
                </Button>
              )}
              <Button
                type="button"
                disabled={faltan > 0 || ocupado !== null || restante > 0}
                onClick={() => void confirmar()}
              >
                {ocupado === "confirmando"
                  ? "Importando..."
                  : restante > 0
                    ? `Confirmar de nuevo en ${restante} s`
                    : "Confirmar importacion"}
              </Button>
            </>
          )}
          {etapa === "resultado" &&
            resultado &&
            resultado.finished &&
            resultado.needsDecision + resultado.needsReview + resultado.conflicts > 0 && (
              <Button type="button" disabled={ocupado !== null} onClick={() => void revisar()}>
                Revisar de nuevo lo pendiente
              </Button>
            )}
          {/* La misma llave: el servidor salta lo que ya aplico y reintenta solo lo que fallo. */}
          {etapa === "resultado" && resultado && !resultado.finished && (
            <Button type="button" disabled={ocupado !== null || restante > 0} onClick={() => void confirmar()}>
              {ocupado === "confirmando"
                ? "Reintentando..."
                : restante > 0
                  ? `Reintentar en ${restante} s`
                  : "Reintentar lo que falto"}
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
}

/** Lo que hizo la confirmacion, fila por fila, con los precios que devolvio el servidor. */
function Resultado({ r }: { r: ConfirmacionDeImportacion }) {
  const fuera = r.rows.filter((f) => f.status !== "CREADA" && f.status !== "ACTUALIZADA");
  const conPromocion = r.rows.filter((f) => f.kind === "DECISION" && f.status === "ACTUALIZADA");
  const temporales = r.rows.filter((f) => f.code === "ERROR_TEMPORAL").length;
  const conFotosPendientes = r.photosPending ?? 0;
  return (
    <div className="space-y-3">
      {!r.finished && temporales > 0 && (
        <Alert variant="error">
          {temporales === 1 ? "1 fila no se pudo aplicar" : `${temporales} filas no se pudieron aplicar`} por un error
          temporal, sin dejar nada a medias. Pulsa Reintentar lo que falto: lo que ya entro no se repite.
        </Alert>
      )}
      {!r.finished && conFotosPendientes > 0 && (
        <Alert variant="error">
          {conFotosPendientes === 1
            ? "1 producto quedo con fotos sin guardar"
            : `${conFotosPendientes} productos quedaron con fotos sin guardar`}{" "}
          por un error temporal. Pulsa Reintentar lo que falto: las fotos que ya se guardaron no se vuelven a subir.
        </Alert>
      )}
      <Alert variant={fuera.length === 0 ? "success" : "info"}>
        {r.created} {r.created === 1 ? "creado" : "creados"} · {r.updated}{" "}
        {r.updated === 1 ? "actualizado" : "actualizados"}
        {r.rejectedByUser > 0 && ` · ${r.rejectedByUser} con el precio rechazado`}
        {r.needsDecision + r.needsReview + r.conflicts + r.errors > 0 &&
          ` · ${r.needsDecision + r.needsReview + r.conflicts + r.errors} sin aplicar`}
      </Alert>

      {conPromocion.length > 0 && (
        <div className="rounded-lg border border-border p-3">
          <p className="text-sm font-medium">Precios nuevos en productos con promocion</p>
          <ul className="mt-2 space-y-1 text-sm">
            {conPromocion.map((f) => (
              <li key={f.row}>
                Fila {f.row} · {f.title}: {f.proposed ? formatCop(f.proposed.priceCents) : "—"}; un cliente paga{" "}
                {f.proposed?.effectivePriceCents == null ? "—" : formatCop(f.proposed.effectivePriceCents)}
                {f.proposed?.promotion
                  ? ` (promocion ${f.proposed.promotion.name}: ${ESTADO_DE_PROMOCION[f.proposed.promotion.status]})`
                  : " (sin promocion)"}
              </li>
            ))}
          </ul>
        </div>
      )}

      {fuera.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-3">
          <p className="flex items-center gap-1.5 text-sm font-medium">
            <AlertTriangle className="size-4 text-muted-foreground" aria-hidden />
            Estas filas no se aplicaron
          </p>
          {/*
            El numero de fila es el mismo que se ve al abrir el archivo en
            Excel. Sin eso, "hay un error" obliga a buscarlo a ojo entre
            cien filas, que es cuando la gente deja de usar la funcion.
          */}
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
            {fuera.map((f) => (
              <li key={f.row}>
                <span className="font-medium text-foreground">
                  Fila {f.row}
                  {f.title ? ` · ${f.title}` : ""}: {ESTADO_DE_FILA[f.status]}.
                </span>{" "}
                {f.message}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Las demas ya quedaron guardadas. Lo pendiente se puede revisar de nuevo sin volver a elegir el archivo:
            lo que ya entro no se duplica.
          </p>
        </div>
      )}

      {r.photoErrors.length > 0 && (
        <ul className="space-y-1 text-sm text-muted-foreground">
          {r.photoErrors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
