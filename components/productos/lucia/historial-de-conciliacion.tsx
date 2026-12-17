"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { History } from "lucide-react";

import {
  eventosConciliacionLuciaAction,
  operacionesDeVariantesLuciaAction,
  revisarReversionLuciaAction,
  unionesLuciaAction,
} from "@/lib/actions/catalogo-lucia";
import type { HistorialDeVariantes } from "@/lib/variantes-lucia";
import {
  CONFLICTOS,
  OPERACIONES,
  type HistorialDeConciliacion,
  type RevisionDeReversion,
  type UnionesHechas,
} from "@/lib/conciliacion-lucia";
import { ESTADOS_IDENTIFICACION, type EstadoIdentificacion } from "@/lib/identificacion-lucia";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";

const fechaYHora = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** El estado de identificacion con su nombre de pantalla; si no es uno conocido, tal cual. */
function estado(e: string | null): string {
  if (!e) return "-";
  return ESTADOS_IDENTIFICACION[e as EstadoIdentificacion] ?? e;
}

function quien(usuarios: Record<string, string>, id: string | null) {
  return id ? usuarios[id] ?? "otro usuario" : "-";
}

/**
 * Historial (Fase 2): cada decision de la conciliacion (vincular, crear,
 * corregir, otro producto, pendiente, conflicto, reabrir) con quien, cuando,
 * por que y el estado antes y despues; y las uniones hechas con "Es este"
 * (Fase 0), con la revision de si se podrian deshacer. Una union nunca se
 * deshace desde aqui: se explica por que y como hacerlo a mano.
 */
export function HistorialDeConciliacionLucia({
  businessId,
  eventosIniciales,
  unionesIniciales,
  variantesIniciales = null,
}: {
  businessId: string;
  eventosIniciales: HistorialDeConciliacion | null;
  unionesIniciales: UnionesHechas | null;
  /** Separaciones y repartos de variantes (Fase 2B). */
  variantesIniciales?: HistorialDeVariantes | null;
}) {
  const [eventos, setEventos] = useState(eventosIniciales);
  const [uniones, setUniones] = useState(unionesIniciales);
  const [variantes, setVariantes] = useState(variantesIniciales);
  const [reversion, setReversion] = useState<RevisionDeReversion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, startCarga] = useTransition();

  function paginaDeEventos(p: number) {
    startCarga(async () => {
      const r = await eventosConciliacionLuciaAction(businessId, p);
      if (r.ok) setEventos(r.valor);
      else setError(r.message);
    });
  }

  function paginaDeUniones(p: number) {
    startCarga(async () => {
      const r = await unionesLuciaAction(businessId, p);
      if (r.ok) setUniones(r.valor);
      else setError(r.message);
    });
  }

  function paginaDeVariantes(p: number) {
    startCarga(async () => {
      const r = await operacionesDeVariantesLuciaAction(businessId, p);
      if (r.ok) setVariantes(r.valor);
      else setError(r.message);
    });
  }

  function revisarReversion(unionId: string) {
    if (reversion?.union.id === unionId) {
      setReversion(null);
      return;
    }
    startCarga(async () => {
      setError(null);
      const r = await revisarReversionLuciaAction(businessId, unionId);
      if (r.ok) setReversion(r.valor);
      else setError(r.message);
    });
  }

  const e = eventos?.eventos;
  const u = uniones?.uniones;
  const ov = variantes?.operaciones;

  return (
    <div className="space-y-6">
      {error && <Alert variant="error">{error}</Alert>}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="size-4" aria-hidden />
            Decisiones de conciliacion
          </CardTitle>
          <CardDescription>
            Cada vinculo, producto creado, correccion y decision sobre una referencia de Lucia, con su motivo. Tambien
            queda en la auditoria del negocio.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!e ? (
            <p className="text-sm text-muted-foreground">No se pudo cargar el historial de decisiones.</p>
          ) : e.elementos.length === 0 ? (
            <p className="text-sm text-muted-foreground">Todavia no hay decisiones de conciliacion.</p>
          ) : (
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Cuando</TableHeaderCell>
                  <TableHeaderCell>Referencia</TableHeaderCell>
                  <TableHeaderCell>Decision</TableHeaderCell>
                  <TableHeaderCell>Identificacion</TableHeaderCell>
                  <TableHeaderCell>Motivo</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {e.elementos.map((ev) => (
                  <TableRow key={ev.id} className="align-top">
                    <TableCell className="min-w-36 text-xs">
                      <p>{fechaYHora(ev.cuando)}</p>
                      <p className="text-muted-foreground">{quien(eventos!.usuarios, ev.usuario)}</p>
                    </TableCell>
                    <TableCell className="min-w-32 text-xs">
                      <p className="font-mono">{ev.codigo ?? "(sin codigo)"}</p>
                      <p className="text-muted-foreground">
                        Id {ev.luciaId} · empresa {ev.empresa}
                      </p>
                    </TableCell>
                    <TableCell className="min-w-40 text-xs">
                      <Badge variant="neutral">{OPERACIONES[ev.operacion]}</Badge>
                      {ev.conflicto && <p className="mt-1 text-muted-foreground">{CONFLICTOS[ev.conflicto]}</p>}
                      {ev.productId && (
                        <p className="mt-1">
                          <Link href={`/admin/productos/${ev.productId}`} target="_blank" className="underline">
                            {ev.operacion === "TRASLADAR" ? "Producto correcto" : "Producto"}
                          </Link>
                          {ev.productoAnterior && (
                            <>
                              {" · "}
                              <Link href={`/admin/productos/${ev.productoAnterior}`} target="_blank" className="underline">
                                antes en este
                              </Link>
                            </>
                          )}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="min-w-36 text-xs">
                      {ev.estadoAntes || ev.estadoDespues ? (
                        <p>
                          {estado(ev.estadoAntes)} → {estado(ev.estadoDespues)}
                        </p>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="min-w-48 text-xs text-muted-foreground">{ev.motivo ?? "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          {e && e.total > e.tamano && (
            <Pagination
              page={e.pagina + 1}
              totalPages={Math.ceil(e.total / e.tamano)}
              pageSize={e.tamano}
              onPageChange={(p) => paginaDeEventos(p - 1)}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Uniones de duplicados</CardTitle>
          <CardDescription>
            Las uniones hechas con &quot;Es este&quot;: que producto se quedo, cual quedo como registro historico y si
            pasaron unidades o fotos. Ninguna se deshace sola; la revision explica que paso despues y el procedimiento
            manual.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!u ? (
            <p className="text-sm text-muted-foreground">No se pudieron cargar las uniones.</p>
          ) : u.elementos.length === 0 ? (
            <p className="text-sm text-muted-foreground">Todavia no hay uniones.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {u.elementos.map((x) => (
                <li key={x.id} className="space-y-2 p-3 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 text-xs">
                      <p className="text-sm">
                        Se quedo{" "}
                        <Link href={`/admin/productos/${x.quedaId}`} target="_blank" className="font-medium underline">
                          {x.quedaTitulo ?? x.quedaSku ?? "el producto"}
                        </Link>
                        ; quedo como registro historico{" "}
                        <Link href={`/admin/productos/${x.creadoId}`} target="_blank" className="underline">
                          {x.creadoTitulo ?? x.creadoSku ?? "el creado"}
                        </Link>
                        .
                      </p>
                      <p className="text-muted-foreground">
                        Id {x.luciaId} de Lucia · {fechaYHora(x.cuando)} · {quien(uniones!.usuarios, x.usuario)} ·{" "}
                        {x.unidadesMovidas > 0 ? `${x.unidadesMovidas.toLocaleString("es-CO")} unidades pasaron` : "sin unidades"}{" "}
                        · {x.fotosAgregadas > 0 ? `${x.fotosAgregadas} fotos agregadas` : "sin fotos agregadas"}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => revisarReversion(x.id)} disabled={cargando}>
                      {reversion?.union.id === x.id ? "Cerrar" : "Se podria deshacer?"}
                    </Button>
                  </div>
                  {reversion?.union.id === x.id && (
                    <div className="space-y-2 rounded-md bg-muted p-2 text-xs" role="status">
                      <p className="font-medium">
                        No se deshace desde mezzi.
                        {reversion.sencilla
                          ? " Nada paso despues de la union: hacerlo a mano seria de poco riesgo."
                          : " Pasaron cosas despues de la union: hacerlo a mano tiene riesgo."}
                      </p>
                      <ul className="list-disc space-y-1 pl-4">
                        {reversion.razones.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                      <p className="font-medium">Procedimiento manual</p>
                      <ol className="list-decimal space-y-1 pl-4 text-muted-foreground">
                        {reversion.procedimiento.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {u && u.total > u.tamano && (
            <Pagination
              page={u.pagina + 1}
              totalPages={Math.ceil(u.total / u.tamano)}
              pageSize={u.tamano}
              onPageChange={(p) => paginaDeUniones(p - 1)}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Variantes</CardTitle>
          <CardDescription>
            Cada separacion de un generico en las variantes de Lucia y cada reparto de sus unidades, con quien, cuando
            y por que. Tambien quedan en la auditoria.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {!ov ? (
            <p className="text-sm text-muted-foreground">No se pudo cargar el historial de variantes.</p>
          ) : ov.elementos.length === 0 ? (
            <p className="text-sm text-muted-foreground">Todavia no se ha separado ningun producto en variantes.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {ov.elementos.map((o) => (
                <li key={o.id} className="space-y-1 p-3 text-xs">
                  <p className="flex flex-wrap items-center gap-2">
                    <Badge variant="neutral">
                      {o.tipo === "SEPARAR"
                        ? "Separacion"
                        : o.tipo === "AGREGAR"
                          ? "Variante agregada"
                          : "Reparto de unidades"}
                    </Badge>
                    <span>{fechaYHora(o.cuando)}</span>
                    <span className="text-muted-foreground">{quien(variantes!.usuarios, o.usuario)}</span>
                    <Link href={`/admin/productos/${o.generico}`} target="_blank" className="underline">
                      {o.tipo === "AGREGAR" ? "variante" : "generico"}
                    </Link>
                  </p>
                  <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
                    {o.resumen.map((linea, i) => (
                      <li key={i}>{linea}</li>
                    ))}
                  </ul>
                  {o.motivo && <p className="text-muted-foreground">Motivo: {o.motivo}</p>}
                </li>
              ))}
            </ul>
          )}
          {ov && ov.total > ov.tamano && (
            <Pagination
              page={ov.pagina + 1}
              totalPages={Math.ceil(ov.total / ov.tamano)}
              pageSize={ov.tamano}
              onPageChange={(p) => paginaDeVariantes(p - 1)}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
