"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, CircleSlash } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import type { ResultadoDePlataforma } from "@/lib/actions/campanas-de-la-plataforma";
import {
  cambiarModoAction,
  decidirExcepcionAction,
  diferenciasDeLaSombraAction,
  excepcionesDeModuloAction,
  gobiernoDelNegocioAction,
  reconocerDiferenciasAction,
} from "@/lib/actions/gobierno-de-herramientas";
import {
  cambiarHerramientasDelAgentePlataformaAction,
  herramientasDelAgentePlataformaAction,
} from "@/lib/actions/herramientas-del-agente";
import {
  BOTON_DE_TRANSICION,
  ESTADO_DE_DIFERENCIA,
  EXCLUSION,
  MODO,
  MODULO,
  REQUISITO,
  claveDe,
  consecuencia,
  diasQueFaltan,
  ladoGobernado,
  ladoLegado,
  ordenar,
  tecnicasEntre,
} from "@/lib/gobierno-de-herramientas";
import { toast } from "@/lib/toast";
import type {
  AgentGovernanceMode,
  AgentTools,
  AgentToolsChange,
  GovernancePreparation,
  ModuleException,
  ShadowDifference,
  ShadowDifferenceKey,
  ShadowDifferenceStatus,
} from "@/types";

export type AccionesDelGobierno = {
  preparacion: (businessId: string) => Promise<ResultadoDePlataforma<GovernancePreparation>>;
  cambiarModo: (
    businessId: string,
    desde: AgentGovernanceMode,
    hacia: AgentGovernanceMode,
  ) => Promise<ResultadoDePlataforma<GovernancePreparation>>;
  diferencias: (businessId: string) => Promise<ResultadoDePlataforma<ShadowDifference[]>>;
  reconocer: (
    businessId: string,
    estado: ShadowDifferenceStatus,
    items: ShadowDifferenceKey[],
    nota?: string | null,
  ) => Promise<ResultadoDePlataforma<{ changed: number }>>;
  excepciones: (businessId: string) => Promise<ResultadoDePlataforma<ModuleException[]>>;
  decidir: (businessId: string, agentId: string, tool: string, aprobar: boolean) => Promise<ResultadoDePlataforma<null>>;
  herramientasDelAgente: (businessId: string, agentId: string) => Promise<ResultadoDePlataforma<AgentTools>>;
  cambiarHerramientas: (
    businessId: string,
    agentId: string,
    c: AgentToolsChange,
  ) => Promise<ResultadoDePlataforma<AgentTools>>;
};

const POR_DEFECTO: AccionesDelGobierno = {
  preparacion: gobiernoDelNegocioAction,
  cambiarModo: cambiarModoAction,
  diferencias: diferenciasDeLaSombraAction,
  reconocer: reconocerDiferenciasAction,
  excepciones: excepcionesDeModuloAction,
  decidir: decidirExcepcionAction,
  herramientasDelAgente: herramientasDelAgentePlataformaAction,
  cambiarHerramientas: cambiarHerramientasDelAgentePlataformaAction,
};

function huecosEnTexto(h: GovernancePreparation["huecos"]): string {
  const partes = [];
  if (h.sinComparar > 0) partes.push(`${h.sinComparar} atencion(es) sin comparar`);
  if (h.fallos > 0) partes.push(`${h.fallos} fallo(s) al calcular`);
  if (h.noElegibles > 0) partes.push(`${h.noElegibles} turno(s) de agentes sin herencia completa`);
  return partes.join(", ");
}

function fecha(iso: string | null): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" });
}

/**
 * El gobierno de herramientas de un negocio (fase 5), en su pestana "Herramientas
 * de agentes": el modo, lo que falta para GOBERNADO, las transiciones, las
 * diferencias que encontro SOMBRA y las excepciones de modulo.
 *
 * <h3>Nada pasa sin confirmar</h3>
 *
 * Cada transicion abre un dialogo que dice que les pasa a los agentes desde el
 * turno siguiente; GOBERNADO ademas pide marcar que se entiende. Se manda el modo
 * que se vio: si otra persona lo cambio, el backend responde 409 y se recarga.
 * Las reglas (que transicion existe, que requisitos) son las del backend: aqui
 * solo se ensenan.
 */
export function GobiernoDelNegocio({
  businessId,
  inicial,
  acciones = POR_DEFECTO,
}: {
  businessId: string;
  inicial: GovernancePreparation | null;
  acciones?: AccionesDelGobierno;
}) {
  const router = useRouter();
  const [p, setP] = useState(inicial);
  const [error, setError] = useState<string | null>(inicial ? null : "No se pudo leer el modo de este negocio.");
  const [pedido, setPedido] = useState<AgentGovernanceMode | null>(null);
  const [entendido, setEntendido] = useState(false);
  const [cambiando, setCambiando] = useState(false);

  const recargar = useCallback(async () => {
    const r = await acciones.preparacion(businessId);
    if (r.ok) {
      setP(r.valor);
      setError(null);
    } else {
      setError(r.mensaje);
    }
  }, [acciones, businessId]);

  async function confirmar() {
    if (!p || !pedido) return;
    setCambiando(true);
    const r = await acciones.cambiarModo(businessId, p.modo, pedido);
    setCambiando(false);
    setPedido(null);
    setEntendido(false);
    if (!r.ok) {
      // Ante un 409 se recarga lo de verdad, pero el mensaje se queda: dice por que cambio.
      if (r.conflicto) {
        const otra = await acciones.preparacion(businessId);
        if (otra.ok) setP(otra.valor);
      }
      setError(r.mensaje);
      return;
    }
    setP(r.valor);
    setError(null);
    toast.success(`Modo cambiado a ${MODO[r.valor.modo].titulo}`);
    router.refresh();
  }

  if (!p) {
    return (
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Gobierno de herramientas">
        <Alert variant="error" title="Modo de gobierno">
          {error}
        </Alert>
      </section>
    );
  }

  const modo = MODO[p.modo];
  const faltanDias = diasQueFaltan(p.diasEnSombra, p.minimoDeDias);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Gobierno de herramientas">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">Modo de gobierno</h3>
            <Badge variant={modo.variante} data-modo={p.modo}>
              {modo.titulo}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{modo.detalle}</p>
          {p.modo === "SOMBRA" && (
            <p className="text-xs text-muted-foreground">
              En SOMBRA desde {fecha(p.sombraDesde)}: {p.diasEnSombra} de {p.minimoDeDias} dias
              {faltanDias > 0 ? ` (faltan ${faltanDias})` : ""}. {p.muestra.elegibles} turnos comparados de agentes
              elegibles.
            </p>
          )}
          {p.modo === "SOMBRA" && p.medicionDesde && p.medicionDesde !== p.sombraDesde && (
            <p className="text-xs text-muted-foreground" data-medicion>
              La medicion cuenta desde {fecha(p.medicionDesde)}
              {p.huecos.ultimo
                ? `: volvio a empezar por ${huecosEnTexto(p.huecos)}.`
                : ": una diferencia tecnica se dio por corregida y hay que verla corregida una ventana entera."}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {p.transiciones.map((t) => (
            <Button
              key={t}
              size="sm"
              variant={t === "LEGADO" ? "outline" : "primary"}
              disabled={t === "GOBERNADO" && !p.listoParaGobernado}
              onClick={() => {
                setEntendido(false);
                setPedido(t);
              }}
            >
              {BOTON_DE_TRANSICION[t]}
            </Button>
          ))}
        </div>
      </div>

      {error && (
        <Alert variant="error" title="No se pudo">
          {error}
        </Alert>
      )}

      {p.modo !== "GOBERNADO" && (
        <div className="space-y-2">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Lo que exige GOBERNADO
          </h4>
          <ul className="space-y-1.5" aria-label="Requisitos para GOBERNADO">
            {p.requisitos.map((c) => (
              <li key={c.requisito} className="flex items-start gap-2 text-sm" data-requisito={c.requisito}>
                {c.cumple ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--success)]" aria-label="Cumple" />
                ) : (
                  <CircleSlash className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-label="Falta" />
                )}
                <span>
                  <span className="font-medium">{REQUISITO[c.requisito]}</span>
                  <span className="text-muted-foreground"> · {c.detalle}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {p.inconsistencias.length > 0 && (
        <Alert variant="warning" title="Asignaciones que GOBERNADO no podria entregar">
          <ul className="list-disc space-y-0.5 pl-5" aria-label="Inconsistencias">
            {p.inconsistencias.map((i) => (
              <li key={`${i.agentId}|${i.clave}`}>
                {i.agente}: {i.clave} ({EXCLUSION[i.motivo]})
              </li>
            ))}
          </ul>
        </Alert>
      )}

      {p.advertencias.length > 0 && (
        <Alert variant="warning" title="Antes de decidir">
          <ul className="list-disc space-y-0.5 pl-5" aria-label="Advertencias">
            {p.advertencias.map((a) => (
              <li key={a.clave}>{a.detalle}</li>
            ))}
          </ul>
        </Alert>
      )}

      <DiferenciasDeLaSombra businessId={businessId} acciones={acciones} onCambio={recargar} />
      <ExcepcionesDeModulo businessId={businessId} acciones={acciones} onCambio={recargar} />

      {pedido && (
        <Dialog
          title={BOTON_DE_TRANSICION[pedido]}
          description={`${p.negocio}: de ${MODO[p.modo].titulo} a ${MODO[pedido].titulo}`}
          onClose={() => setPedido(null)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPedido(null)} disabled={cambiando}>
                Cancelar
              </Button>
              <Button
                variant={pedido === "LEGADO" ? "destructive" : "primary"}
                onClick={() => void confirmar()}
                loading={cambiando}
                disabled={pedido === "GOBERNADO" && !entendido}
              >
                Confirmar
              </Button>
            </div>
          }
        >
          <div className="space-y-3 text-sm">
            <p>{consecuencia(p.modo, pedido)}</p>
            {pedido === "GOBERNADO" && (
              <>
                <label className="flex items-start gap-2">
                  <Checkbox className="mt-0.5" checked={entendido} onChange={() => setEntendido((v) => !v)} />
                  <span>
                    Entiendo que desde el turno siguiente los agentes de {p.negocio} reciben solo lo que tienen
                    asignado, y que se puede volver a LEGADO en cualquier momento.
                  </span>
                </label>
              </>
            )}
          </div>
        </Dialog>
      )}
    </section>
  );
}

/**
 * Lo que encontro SOMBRA, agregado por agente y herramienta (fase 6).
 *
 * Dos clases: las tecnicas (algo que no deberia pasar) se corrigen y solo se
 * marcan como corregidas; las administrativas (una decision) se aceptan como
 * esperadas con su motivo. Cada una dice que hace hoy LEGADO y que haria
 * GOBERNADO, y quien la reconocio y por que. El backend vuelve a comprobarlo:
 * una tecnica nunca entra como esperada aunque se pidiera.
 */
function DiferenciasDeLaSombra({
  businessId,
  acciones,
  onCambio,
}: {
  businessId: string;
  acciones: AccionesDelGobierno;
  onCambio: () => Promise<void>;
}) {
  const [lista, setLista] = useState<ShadowDifference[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const [guardando, setGuardando] = useState(false);
  const [aceptando, setAceptando] = useState(false);
  const [motivo, setMotivo] = useState("");

  useEffect(() => {
    let vigente = true;
    acciones.diferencias(businessId).then((r) => {
      if (!vigente) return;
      if (r.ok) setLista(r.valor);
      else setError(r.mensaje);
    });
    return () => {
      vigente = false;
    };
  }, [acciones, businessId]);

  const ordenadas = useMemo(() => (lista ? ordenar(lista) : []), [lista]);
  const elegidas = ordenadas.filter((d) => marcadas.has(claveDe(d)));
  const tecnicasElegidas = tecnicasEntre(elegidas);

  async function reconocer(estado: ShadowDifferenceStatus, nota?: string) {
    const items: ShadowDifferenceKey[] = elegidas.map((d) => ({ agentId: d.agentId, tool: d.clave, kind: d.tipo }));
    if (items.length === 0) return;
    setGuardando(true);
    const r = await acciones.reconocer(businessId, estado, items, nota ?? null);
    setGuardando(false);
    if (!r.ok) {
      setError(r.mensaje);
      if (r.conflicto) {
        const otra = await acciones.diferencias(businessId);
        if (otra.ok) setLista(otra.valor);
      }
      return;
    }
    setError(null);
    setAceptando(false);
    setMotivo("");
    toast.success(`${r.valor.changed} diferencia(s) marcadas como ${ESTADO_DE_DIFERENCIA[estado].titulo.toLowerCase()}`);
    setMarcadas(new Set());
    const otra = await acciones.diferencias(businessId);
    if (otra.ok) setLista(otra.valor);
    await onCambio();
  }

  function alternar(clave: string) {
    setMarcadas((antes) => {
      const nuevo = new Set(antes);
      if (nuevo.has(clave)) nuevo.delete(clave);
      else nuevo.add(clave);
      return nuevo;
    });
  }

  const motivoValido = motivo.trim().length >= 10 && motivo.trim().length <= 500;

  return (
    <div className="space-y-2" aria-label="Diferencias de la sombra" role="region">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Diferencias de la sombra
        </h4>
        {ordenadas.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={elegidas.length === 0 || guardando || tecnicasElegidas.length > 0}
              title={tecnicasElegidas.length > 0 ? "Las tecnicas se corrigen: no se aceptan como esperadas" : undefined}
              onClick={() => setAceptando(true)}
            >
              Aceptar como esperadas
            </Button>
            <Button size="sm" variant="outline" disabled={elegidas.length === 0 || guardando} onClick={() => void reconocer("CORREGIDA")}>
              Marcar como corregidas
            </Button>
            <Button size="sm" variant="ghost" disabled={elegidas.length === 0 || guardando} onClick={() => void reconocer("PENDIENTE")}>
              Volver a pendientes
            </Button>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Las tecnicas se corrigen y se marcan como corregidas; si reaparecen, vuelven a pendientes. Las administrativas
        son decisiones: para activar GOBERNADO cada una tiene que aceptarse con su motivo. Si cambia su causa, hay que
        reconocerla otra vez.
      </p>
      {error && (
        <Alert variant="error" title="No se pudo">
          {error}
        </Alert>
      )}
      {tecnicasElegidas.length > 0 && (
        <p className="text-xs text-muted-foreground" role="note">
          {tecnicasElegidas.length} de las marcadas son tecnicas: no se pueden aceptar como esperadas, se corrigen.
        </p>
      )}
      {lista === null && !error ? (
        <p className="text-sm text-muted-foreground">Cargando las diferencias...</p>
      ) : ordenadas.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin diferencias: lo de siempre y lo gobernado coinciden en los turnos comparados.</p>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell className="w-8" />
              <TableHeaderCell>Agente</TableHeaderCell>
              <TableHeaderCell>Herramienta</TableHeaderCell>
              <TableHeaderCell>Hoy (LEGADO)</TableHeaderCell>
              <TableHeaderCell>En GOBERNADO</TableHeaderCell>
              <TableHeaderCell>Clase</TableHeaderCell>
              <TableHeaderCell>Veces</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ordenadas.map((d) => {
              const k = claveDe(d);
              const estado = ESTADO_DE_DIFERENCIA[d.estado];
              return (
                <TableRow key={k} data-diferencia={k}>
                  <TableCell>
                    <Checkbox
                      checked={marcadas.has(k)}
                      onChange={() => alternar(k)}
                      aria-label={`${d.agente}: ${d.etiqueta}`}
                    />
                  </TableCell>
                  <TableCell>{d.agente}</TableCell>
                  <TableCell>
                    <p>{d.etiqueta}</p>
                    {d.motivo && <p className="text-xs text-muted-foreground">{EXCLUSION[d.motivo]}</p>}
                  </TableCell>
                  <TableCell>{ladoLegado(d)}</TableCell>
                  <TableCell>{ladoGobernado(d)}</TableCell>
                  <TableCell>
                    {d.tecnica ? (
                      <Badge variant="danger">Tecnica: se corrige</Badge>
                    ) : (
                      <Badge variant="neutral">Administrativa</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <p>{d.veces}</p>
                    <p className="text-xs text-muted-foreground">{fecha(d.ultimaVez)}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant={estado.variante}>{estado.titulo}</Badge>
                    {d.nota && (
                      <p className="mt-1 max-w-56 text-xs text-muted-foreground" data-nota>
                        {d.nota} ({fecha(d.reconocidaEn)})
                      </p>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      {aceptando && (
        <Dialog
          title="Aceptar como esperadas"
          description={`${elegidas.length} diferencia(s) administrativa(s)`}
          onClose={() => setAceptando(false)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setAceptando(false)} disabled={guardando}>
                Cancelar
              </Button>
              <Button onClick={() => void reconocer("ESPERADA", motivo)} loading={guardando} disabled={!motivoValido}>
                Aceptar
              </Button>
            </div>
          }
        >
          <div className="space-y-3 text-sm">
            <ul className="list-disc space-y-0.5 pl-5" aria-label="Diferencias a aceptar">
              {elegidas.map((d) => (
                <li key={claveDe(d)}>
                  {d.agente}: {d.etiqueta}. Hoy {ladoLegado(d).toLowerCase()}; en GOBERNADO{" "}
                  {ladoGobernado(d).toLowerCase()}
                  {d.motivo ? ` (${EXCLUSION[d.motivo]})` : ""}.
                </li>
              ))}
            </ul>
            <Field
              label="Motivo de la decision"
              htmlFor="motivo-de-la-decision"
              hint="Entre 10 y 500 caracteres. Queda en la bitacora con tu nombre."
            >
              <textarea
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                rows={3}
                maxLength={500}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Por que esta diferencia es una decision y no un error"
              />
            </Field>
          </div>
        </Dialog>
      )}
    </div>
  );
}

/** Las heredadas que se conservan sin su modulo: conservarlas como excepcion o retirarlas. */
function ExcepcionesDeModulo({
  businessId,
  acciones,
  onCambio,
}: {
  businessId: string;
  acciones: AccionesDelGobierno;
  onCambio: () => Promise<void>;
}) {
  const [lista, setLista] = useState<ModuleException[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [retirar, setRetirar] = useState<ModuleException | null>(null);

  const cargar = useCallback(async () => {
    const r = await acciones.excepciones(businessId);
    if (r.ok) setLista(r.valor);
    else setError(r.mensaje);
  }, [acciones, businessId]);

  useEffect(() => {
    let vigente = true;
    acciones.excepciones(businessId).then((r) => {
      if (!vigente) return;
      if (r.ok) setLista(r.valor);
      else setError(r.mensaje);
    });
    return () => {
      vigente = false;
    };
  }, [acciones, businessId]);

  async function decidir(e: ModuleException, aprobar: boolean) {
    setOcupado(`${e.agentId}|${e.clave}`);
    const r = await acciones.decidir(businessId, e.agentId, e.clave, aprobar);
    setOcupado(null);
    if (!r.ok) {
      setError(r.mensaje);
      return;
    }
    toast.success(aprobar ? `${e.etiqueta}: se conserva como excepcion` : `${e.etiqueta}: sin excepcion`);
    await cargar();
    await onCambio();
  }

  async function retirarHerramienta(e: ModuleException) {
    setRetirar(null);
    setOcupado(`${e.agentId}|${e.clave}`);
    const vista = await acciones.herramientasDelAgente(businessId, e.agentId);
    if (!vista.ok) {
      setOcupado(null);
      setError(vista.mensaje);
      return;
    }
    const r = await acciones.cambiarHerramientas(businessId, e.agentId, {
      version: vista.valor.version,
      agregar: [],
      quitar: [e.clave],
      marcarRevisadas: [],
    });
    setOcupado(null);
    if (!r.ok) {
      setError(r.mensaje);
      return;
    }
    toast.success(`${e.etiqueta}: retirada de ${e.agente}`);
    await cargar();
    await onCambio();
  }

  if (lista !== null && lista.length === 0 && !error) return null;

  return (
    <div className="space-y-2" aria-label="Excepciones de modulo" role="region">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Excepciones de modulo</h4>
      <p className="text-xs text-muted-foreground">
        Herramientas heredadas que nunca exigieron su modulo y que este negocio tiene apagado. Se conservan mientras
        alguien decide: conservarlas como excepcion o retirarlas.
      </p>
      {error && (
        <Alert variant="error" title="No se pudo">
          {error}
        </Alert>
      )}
      {lista === null && !error ? (
        <p className="text-sm text-muted-foreground">Cargando las excepciones...</p>
      ) : (
        <ul className="space-y-2" aria-label="Lista de excepciones de modulo">
          {(lista ?? []).map((e) => {
            const k = `${e.agentId}|${e.clave}`;
            return (
              <li key={k} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3" data-excepcion={k}>
                <span className="min-w-0 text-sm">
                  <span className="font-medium">{e.agente}</span> · {e.etiqueta}{" "}
                  <span className="text-muted-foreground">({e.modulos.join(", ")})</span>
                  <Badge className="ml-2" variant={e.aprobada ? "success" : "warning"}>
                    {MODULO[e.estado]}
                  </Badge>
                </span>
                <span className="flex flex-wrap gap-2">
                  {e.aprobada ? (
                    <Button size="sm" variant="outline" loading={ocupado === k} onClick={() => void decidir(e, false)}>
                      Quitar la aprobacion
                    </Button>
                  ) : (
                    <Button size="sm" loading={ocupado === k} onClick={() => void decidir(e, true)}>
                      Conservar como excepcion
                    </Button>
                  )}
                  <Button size="sm" variant="destructive" disabled={ocupado === k} onClick={() => setRetirar(e)}>
                    Retirar herramienta
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {retirar && (
        <Dialog
          title="Retirar herramienta"
          description={`${retirar.agente} · ${retirar.etiqueta}`}
          onClose={() => setRetirar(null)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRetirar(null)}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={() => void retirarHerramienta(retirar)}>
                Retirar
              </Button>
            </div>
          }
        >
          <p className="text-sm">
            Se le quita la asignacion heredada a {retirar.agente}. Queda en la bitacora y se puede volver a asignar
            cuando el negocio encienda el modulo.
          </p>
        </Dialog>
      )}
    </div>
  );
}
