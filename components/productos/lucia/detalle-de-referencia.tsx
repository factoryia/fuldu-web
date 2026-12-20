"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import {
  crearConciliacionLuciaAction,
  decidirConciliacionLuciaAction,
  revisarCreacionConciliacionLuciaAction,
  revisarVinculoConciliacionLuciaAction,
  vincularConciliacionLuciaAction,
} from "@/lib/actions/catalogo-lucia";
import {
  CONFLICTOS,
  OPERACIONES,
  conflictoSugerido,
  dondeSeCorrige,
  nuevaClave,
  type CandidatoDeLucia,
  type CandidatoEvaluado,
  type DetalleDePendiente,
  type HechoDeConciliacion,
  type RevisionDeCreacion,
  type RevisionDeVinculo,
  type TipoDeConflicto,
} from "@/lib/conciliacion-lucia";
import { formatCop } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SelectNative } from "@/components/ui/select-native";
import { CorregirVinculo } from "@/components/productos/lucia/corregir-vinculo";
import {
  InsigniaDeCoincidencia,
  InsigniaDeEstado,
  LoQueDiceLaRevision,
  Motivo,
  RazonesDelCandidato,
} from "@/components/productos/lucia/revision-de-conciliacion";

/** Cuantos candidatos se comparan lado a lado. */
const EN_LA_TABLA = 4;

export interface PermisosDeConciliacion {
  /** PUT_PRODUCTOS: vincular y corregir vinculos. */
  vincular: boolean;
  /** POST_PRODUCTOS: crear el producto desde la referencia. */
  crear: boolean;
}

type Decidible = "PRODUCTO_DIFERENTE" | "DEJAR_PENDIENTE" | "CONFLICTO_LUCIA" | "REABRIR";

type Accion =
  | { tipo: "vincular"; producto: CandidatoDeLucia; revision: RevisionDeVinculo; clave: string }
  | { tipo: "crear"; revision: RevisionDeCreacion; clave: string }
  | { tipo: "decidir"; operacion: Decidible; producto: CandidatoDeLucia | null; clave: string }
  | { tipo: "corregir" };

const fechaYHora = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("es-CO", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

const precio = (centavos: number | null) => (centavos === null ? "Sin precio" : formatCop(centavos));

/** Lo que dice cada lado, fila por fila, para comparar a ojo antes de decidir. */
function Comparacion({ detalle, candidatos }: { detalle: DetalleDePendiente; candidatos: CandidatoEvaluado[] }) {
  const r = detalle.referencia;
  const filas: { etiqueta: string; lucia: string; mezzi: (c: CandidatoDeLucia) => string }[] = [
    { etiqueta: "Nombre", lucia: r.nombre ?? "(sin nombre)", mezzi: (c) => c.titulo },
    {
      etiqueta: "Codigo / SKU",
      lucia: r.codigo ? `${r.codigo}${r.codigoUnico ? "" : " (repetido en Lucia)"}` : "(sin codigo)",
      mezzi: (c) => c.sku,
    },
    { etiqueta: "Marca", lucia: r.marca ?? "-", mezzi: (c) => c.marca ?? "-" },
    { etiqueta: "Categoria", lucia: r.categoria ?? "-", mezzi: (c) => c.categoria ?? "-" },
    { etiqueta: "Precio", lucia: precio(r.precioCentavos), mezzi: (c) => formatCop(c.precioCentavos) },
    {
      etiqueta: "En fuldu",
      lucia: r.codigoDeBarras ? `Codigo de barras ${r.codigoDeBarras}` : "-",
      mezzi: (c) => `${c.publicado ? "Publicado" : "Sin publicar"} · ${c.disponible ? "disponible" : "no disponible"}`,
    },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-xs">
        <thead>
          <tr className="border-b border-border text-left">
            <th className="py-1 pr-2 font-medium text-muted-foreground" />
            <th className="py-1 pr-2 font-medium">Lucia (id {r.luciaId})</th>
            {candidatos.map((c) => (
              <th key={c.candidato.productId} className="py-1 pr-2 align-top font-medium">
                <Link href={`/admin/productos/${c.candidato.productId}`} target="_blank" className="underline">
                  fuldu
                </Link>{" "}
                <InsigniaDeCoincidencia coincidencia={c.coincidencia} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.etiqueta} className="border-b border-border/60 align-top">
              <th scope="row" className="py-1 pr-2 text-left font-medium text-muted-foreground">
                {f.etiqueta}
              </th>
              <td className="py-1 pr-2 break-words">{f.lucia}</td>
              {candidatos.map((c) => (
                <td key={c.candidato.productId} className="py-1 pr-2 break-words">
                  {f.mezzi(c.candidato)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Una referencia de Lucia pendiente, con todo lo necesario para decidir:
 * comparacion con los candidatos (y por que se proponen), vincular o crear con
 * vista previa del backend, marcar que es otro producto, dejarla pendiente o
 * marcar un conflicto que se corrige en Lucia. Nada vincula ni crea solo.
 */
export function DetalleDeReferencia({
  businessId,
  detalle,
  permisos,
  onCambio,
}: {
  businessId: string;
  detalle: DetalleDePendiente;
  permisos: PermisosDeConciliacion;
  /** Algo cambio (con el mensaje para la persona): hay que recargar. */
  onCambio: (mensaje: string) => void;
}) {
  const r = detalle.referencia;
  const [accion, setAccion] = useState<Accion | null>(null);
  const [motivo, setMotivo] = useState("");
  const [conflicto, setConflicto] = useState<TipoDeConflicto>(conflictoSugerido(r));
  const [error, setError] = useState<string | null>(null);
  /** Revisar (vistas previas) y confirmar van por separado: el boton de confirmar solo dice "...ando" al confirmar. */
  const [revisando, startRevision] = useTransition();
  const [confirmando, startConfirmacion] = useTransition();
  const trabajando = revisando || confirmando;

  const pendiente = detalle.estado !== null;
  const enTabla = detalle.candidatos.slice(0, EN_LA_TABLA);
  const descartados = detalle.candidatos.filter((c) => c.coincidencia === "DESCARTADO").length;
  const seCorrigeEnLucia = dondeSeCorrige(r) === "LUCIA";

  function abrir(a: Accion) {
    setError(null);
    setMotivo("");
    setAccion(a);
  }

  function despues(r2: { ok: true; valor: HechoDeConciliacion } | { ok: false; message: string }, hecho: string) {
    if (!r2.ok) {
      // Bloqueada o cambio desde la vista previa: nada cambio; se cierra para volver a revisar.
      setError(r2.message);
      setAccion(null);
      return;
    }
    setAccion(null);
    onCambio(r2.valor.escritura === "YA_HECHA" ? "Eso ya estaba hecho: no se repitio." : hecho);
  }

  function revisarVinculo(c: CandidatoDeLucia) {
    startRevision(async () => {
      setError(null);
      const v = await revisarVinculoConciliacionLuciaAction(businessId, r.empresa, r.luciaId, c.productId);
      if (!v.ok) {
        setError(v.message);
        return;
      }
      abrir({ tipo: "vincular", producto: c, revision: v.valor, clave: nuevaClave() });
    });
  }

  function vincular(a: Extract<Accion, { tipo: "vincular" }>) {
    startConfirmacion(async () => {
      const v = await vincularConciliacionLuciaAction(businessId, r.empresa, r.luciaId, {
        producto: a.producto.productId,
        huella: a.revision.huella,
        motivo,
        clave: a.clave,
      });
      despues(v, `La referencia ${r.luciaId} quedo vinculada con "${a.producto.titulo}".`);
    });
  }

  function revisarCreacion() {
    startRevision(async () => {
      setError(null);
      const v = await revisarCreacionConciliacionLuciaAction(businessId, r.empresa, r.luciaId);
      if (!v.ok) {
        setError(v.message);
        return;
      }
      abrir({ tipo: "crear", revision: v.valor, clave: nuevaClave() });
    });
  }

  function crear(a: Extract<Accion, { tipo: "crear" }>) {
    startConfirmacion(async () => {
      const v = await crearConciliacionLuciaAction(businessId, r.empresa, r.luciaId, {
        huella: a.revision.huella,
        motivo,
        clave: a.clave,
      });
      despues(v, `Se creo el producto ${a.revision.sku ?? ""} sin publicar, vinculado con la referencia ${r.luciaId}.`);
    });
  }

  function decidir(a: Extract<Accion, { tipo: "decidir" }>) {
    startConfirmacion(async () => {
      const v = await decidirConciliacionLuciaAction(businessId, r.empresa, r.luciaId, {
        operacion: a.operacion,
        producto: a.producto?.productId ?? null,
        conflicto: a.operacion === "CONFLICTO_LUCIA" ? conflicto : null,
        motivo,
        clave: a.clave,
      });
      const que: Record<Decidible, string> = {
        PRODUCTO_DIFERENTE: `"${a.producto?.titulo ?? ""}" no se volvera a proponer para la referencia ${r.luciaId}.`,
        DEJAR_PENDIENTE: `La referencia ${r.luciaId} queda pendiente, con tu nota.`,
        CONFLICTO_LUCIA: `La referencia ${r.luciaId} queda marcada para corregir en Lucia.`,
        REABRIR: `La referencia ${r.luciaId} vuelve a estar pendiente, con todos sus candidatos.`,
      };
      despues(v, que[a.operacion]);
    });
  }

  const motivoObligatorio =
    accion?.tipo === "decidir" && (accion.operacion === "DEJAR_PENDIENTE" || accion.operacion === "CONFLICTO_LUCIA");

  return (
    <div className="space-y-4 rounded-md border border-border bg-background p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant={seCorrigeEnLucia ? "danger" : "neutral"}>
          {seCorrigeEnLucia ? "El codigo se corrige en Lucia" : "Se resuelve en fuldu"}
        </Badge>
        {detalle.estado === "CONFLICTO_LUCIA" && detalle.conflicto && (
          <Badge variant="danger">{CONFLICTOS[detalle.conflicto]}</Badge>
        )}
        {r.importadaEn && (
          <span className="text-muted-foreground">
            Ultima importacion aplicada: {fechaYHora(r.importadaEn)} (fila {r.fila})
          </span>
        )}
      </div>
      {detalle.nota && <p className="text-xs text-muted-foreground">Nota: {detalle.nota}</p>}
      {r.motivos.length > 0 && (
        <div className="text-xs">
          <p className="font-medium">Por que quedo sin resolver al importar</p>
          <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
            {r.motivos.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {detalle.vinculo ? (
        <div className="space-y-2 text-xs">
          <p>
            Ya esta vinculada
            {detalle.productoVinculado ? (
              <>
                {" "}
                con{" "}
                <Link href={`/admin/productos/${detalle.productoVinculado.id}`} target="_blank" className="underline">
                  {detalle.productoVinculado.titulo}
                </Link>{" "}
                <span className="font-mono text-muted-foreground">SKU {detalle.productoVinculado.sku}</span>
              </>
            ) : (
              " con un producto que ya no esta en fuldu"
            )}
            .
          </p>
          {permisos.vincular &&
            (accion?.tipo === "corregir" ? (
              <CorregirVinculo
                businessId={businessId}
                empresa={r.empresa}
                luciaId={r.luciaId}
                onHecho={(m) => {
                  setAccion(null);
                  onCambio(m);
                }}
                onCerrar={() => setAccion(null)}
              />
            ) : (
              <Button size="sm" variant="outline" onClick={() => abrir({ tipo: "corregir" })}>
                Corregir vinculo
              </Button>
            ))}
        </div>
      ) : (
        <>
          {enTabla.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Ningun producto de fuldu se parece a esta referencia: si de verdad no existe, puedes crearlo.
            </p>
          ) : (
            <Comparacion detalle={detalle} candidatos={enTabla} />
          )}

          {detalle.candidatos.length > 0 && (
            <ul className="space-y-3">
              {detalle.candidatos.map((c) => {
                const abierta =
                  accion !== null &&
                  (accion.tipo === "vincular" || accion.tipo === "decidir") &&
                  accion.producto?.productId === c.candidato.productId;
                const ofreceVincular =
                  permisos.vincular &&
                  (c.coincidencia === "EXACTA" || c.coincidencia === "PROBABLE" || c.coincidencia === "POSIBLE_VARIANTE");
                return (
                  <li key={c.candidato.productId} className="space-y-1 border-l-2 border-border pl-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words">
                          <InsigniaDeCoincidencia coincidencia={c.coincidencia} />{" "}
                          <Link href={`/admin/productos/${c.candidato.productId}`} target="_blank" className="underline">
                            {c.candidato.titulo}
                          </Link>{" "}
                          <span className="font-mono text-xs text-muted-foreground">SKU {c.candidato.sku}</span>
                        </p>
                        <RazonesDelCandidato evaluacion={c} />
                      </div>
                      {!abierta && (
                        <div className="flex flex-wrap gap-2">
                          {ofreceVincular && (
                            <Button size="sm" onClick={() => revisarVinculo(c.candidato)} disabled={trabajando}>
                              Revisar vinculo
                            </Button>
                          )}
                          {c.coincidencia !== "DESCARTADO" && c.coincidencia !== "YA_VINCULADO" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                abrir({ tipo: "decidir", operacion: "PRODUCTO_DIFERENTE", producto: c.candidato, clave: nuevaClave() })
                              }
                              disabled={trabajando}
                            >
                              Es otro producto
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                    {abierta && accion?.tipo === "vincular" && (
                      <div className="space-y-2 rounded-md bg-muted p-2">
                        <p className="flex flex-wrap items-center gap-1 text-xs">
                          Quedaria: <InsigniaDeEstado estado={accion.revision.estadoResultante} />
                        </p>
                        <LoQueDiceLaRevision
                          bloqueos={accion.revision.bloqueos}
                          avisos={accion.revision.avisos}
                          intacto={accion.revision.intacto}
                        />
                        {accion.revision.bloqueos.length === 0 && (
                          <Motivo valor={motivo} onChange={setMotivo} disabled={trabajando} />
                        )}
                        <div className="flex flex-wrap gap-2">
                          {accion.revision.bloqueos.length === 0 && (
                            <Button size="sm" onClick={() => vincular(accion)} disabled={trabajando}>
                              {confirmando ? "Vinculando..." : "Confirmar vinculo"}
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" onClick={() => setAccion(null)} disabled={trabajando}>
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    )}
                    {abierta && accion?.tipo === "decidir" && (
                      <div className="space-y-2 rounded-md bg-muted p-2">
                        <p className="text-xs">
                          No se vincula ni se cambia el producto: solo deja de proponerse para esta referencia. Se puede
                          reabrir.
                        </p>
                        <Motivo valor={motivo} onChange={setMotivo} disabled={trabajando} />
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" onClick={() => decidir(accion)} disabled={trabajando}>
                            {confirmando ? "Guardando..." : "Es otro producto"}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setAccion(null)} disabled={trabajando}>
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {pendiente && (
            <div className="space-y-2 border-t border-border pt-3">
              <div className="flex flex-wrap gap-2">
                {permisos.crear && (
                  <Button size="sm" variant="outline" onClick={revisarCreacion} disabled={trabajando}>
                    Crear producto desde Lucia
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => abrir({ tipo: "decidir", operacion: "DEJAR_PENDIENTE", producto: null, clave: nuevaClave() })}
                  disabled={trabajando}
                >
                  Dejar pendiente
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => abrir({ tipo: "decidir", operacion: "CONFLICTO_LUCIA", producto: null, clave: nuevaClave() })}
                  disabled={trabajando}
                >
                  Conflicto en Lucia
                </Button>
                {(detalle.estado === "CONFLICTO_LUCIA" || descartados > 0) && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => abrir({ tipo: "decidir", operacion: "REABRIR", producto: null, clave: nuevaClave() })}
                    disabled={trabajando}
                  >
                    Reabrir
                  </Button>
                )}
              </div>

              {accion?.tipo === "crear" && (
                <div className="space-y-2 rounded-md bg-muted p-2 text-xs">
                  {accion.revision.sku && (
                    <p>
                      Se crearia sin publicar con el SKU <span className="font-mono">{accion.revision.sku}</span>, con
                      nombre, precio, categoria y marca de Lucia.
                    </p>
                  )}
                  <p className="flex flex-wrap items-center gap-1">
                    Quedaria: <InsigniaDeEstado estado={accion.revision.estadoResultante} />
                  </p>
                  <LoQueDiceLaRevision bloqueos={accion.revision.bloqueos} avisos={accion.revision.avisos} />
                  {accion.revision.bloqueos.length === 0 && (
                    <Motivo valor={motivo} onChange={setMotivo} disabled={trabajando} />
                  )}
                  <div className="flex flex-wrap gap-2">
                    {accion.revision.bloqueos.length === 0 && (
                      <Button size="sm" onClick={() => crear(accion)} disabled={trabajando}>
                        {confirmando ? "Creando..." : "Confirmar y crear"}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setAccion(null)} disabled={trabajando}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}

              {accion?.tipo === "decidir" && accion.producto === null && (
                <div className="space-y-2 rounded-md bg-muted p-2 text-xs">
                  {accion.operacion === "CONFLICTO_LUCIA" && (
                    <>
                      <p>
                        El codigo o los datos de esta referencia estan mal en Lucia: fuldu no inventa ni elige codigos.
                        Queda marcada hasta que Lucia la corrija y llegue en una nueva exportacion.
                      </p>
                      <label className="block space-y-1">
                        <span className="font-medium">Que esta mal</span>
                        <SelectNative
                          value={conflicto}
                          onChange={(e) => setConflicto(e.target.value as TipoDeConflicto)}
                          className="h-9"
                        >
                          {(Object.keys(CONFLICTOS) as TipoDeConflicto[]).map((k) => (
                            <option key={k} value={k}>
                              {CONFLICTOS[k]}
                            </option>
                          ))}
                        </SelectNative>
                      </label>
                    </>
                  )}
                  {accion.operacion === "DEJAR_PENDIENTE" && (
                    <p>Sigue pendiente, con tu nota para quien la retome. No cambia nada mas.</p>
                  )}
                  {accion.operacion === "REABRIR" && (
                    <p>Quita el conflicto y vuelve a proponer los candidatos marcados como otro producto.</p>
                  )}
                  <Motivo valor={motivo} onChange={setMotivo} obligatorio={motivoObligatorio} disabled={trabajando} />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => decidir(accion)}
                      disabled={trabajando || (motivoObligatorio && !motivo.trim())}
                    >
                      {confirmando ? "Guardando..." : OPERACIONES[accion.operacion]}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setAccion(null)} disabled={trabajando}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {detalle.filasDeStock.length > 0 && (
        <div className="space-y-1 text-xs">
          <p className="font-medium">
            {detalle.filasDeStock.length === 1
              ? "1 fila de la ultima carga de stock se rechazo con este codigo"
              : `${detalle.filasDeStock.length} filas de la ultima carga de stock se rechazaron con este codigo`}
          </p>
          <ul className="space-y-0.5 text-muted-foreground">
            {detalle.filasDeStock.slice(0, 10).map((f) => (
              <li key={`${f.fila}-${f.ubicacion ?? ""}`}>
                Fila {f.fila}
                {f.ubicacion ? ` · ${f.ubicacion}` : ""}
                {f.motivo ? ` · ${f.motivo}` : ""}
              </li>
            ))}
          </ul>
          <p className="text-muted-foreground">
            Resolver la referencia no carga esas unidades: hay que subir el stock otra vez cuando todo este vinculado.
          </p>
        </div>
      )}

      {detalle.historial.length > 0 && (
        <div className="space-y-1 text-xs">
          <p className="font-medium">Historial de esta referencia</p>
          <ul className="space-y-1">
            {detalle.historial.map((e) => (
              <li key={e.id} className="text-muted-foreground">
                <span className="text-foreground">{OPERACIONES[e.operacion]}</span> · {fechaYHora(e.cuando)}
                {e.usuario ? ` · ${detalle.usuarios[e.usuario] ?? "otro usuario"}` : ""}
                {e.conflicto ? ` · ${CONFLICTOS[e.conflicto]}` : ""}
                {e.motivo ? ` · ${e.motivo}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
