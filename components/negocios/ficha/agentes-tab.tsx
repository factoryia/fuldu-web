"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { AvisoDeTransicion, EditorDeHerramientasDelAgente } from "@/components/agentes/herramientas-del-agente";
import type { ResultadoDePlataforma } from "@/lib/actions/campanas-de-la-plataforma";
import {
  agentesDelNegocioAction,
  cambiarHerramientasDelAgentePlataformaAction,
  fichaDelAgenteAction,
  herramientasDelAgentePlataformaAction,
  heredarHerramientasDeAgentesAction,
  vistaPreviaDeLaHerenciaDeAgentesAction,
} from "@/lib/actions/herramientas-del-agente";
import { registrarComoNuevoAction, resolucionDelAgenteAction } from "@/lib/actions/gobierno-de-herramientas";
import { EXCLUSION, MODULO } from "@/lib/gobierno-de-herramientas";
import { BLOQUEO, RESULTADO, SITUACION } from "@/lib/herramientas-del-agente";
import { HERENCIA } from "@/lib/herramientas-del-negocio";
import { toast } from "@/lib/toast";
import type {
  AgentGovernanceMode,
  AgentToolResolution,
  AgentTools,
  AgentToolsChange,
  AgentsInheritancePreview,
  AgentsInheritanceResult,
  PlatformAgentDetail,
  PlatformAgentSummary,
} from "@/types";

type Acciones = {
  recargarLista: (businessId: string) => Promise<ResultadoDePlataforma<PlatformAgentSummary[]>>;
  ficha: (businessId: string, agentId: string) => Promise<ResultadoDePlataforma<PlatformAgentDetail>>;
  herramientas: (businessId: string, agentId: string) => Promise<ResultadoDePlataforma<AgentTools>>;
  guardar: (businessId: string, agentId: string, c: AgentToolsChange) => Promise<ResultadoDePlataforma<AgentTools>>;
  vistaPrevia: (businessId: string) => Promise<ResultadoDePlataforma<AgentsInheritancePreview>>;
  heredar: (businessId: string, agentId?: string) => Promise<ResultadoDePlataforma<AgentsInheritanceResult>>;
  /** Fase 5: como se resuelven sus herramientas y el registro como nuevo de uno sin marca. */
  resolucion?: (businessId: string, agentId: string) => Promise<ResultadoDePlataforma<AgentToolResolution>>;
  registrarComoNuevo?: (businessId: string, agentId: string) => Promise<ResultadoDePlataforma<null>>;
};

const POR_DEFECTO: Acciones = {
  recargarLista: agentesDelNegocioAction,
  ficha: fichaDelAgenteAction,
  herramientas: herramientasDelAgentePlataformaAction,
  guardar: cambiarHerramientasDelAgentePlataformaAction,
  vistaPrevia: vistaPreviaDeLaHerenciaDeAgentesAction,
  heredar: heredarHerramientasDeAgentesAction,
  resolucion: resolucionDelAgenteAction,
  registrarComoNuevo: registrarComoNuevoAction,
};

const CANAL: Record<string, string> = { META: "WhatsApp", INSTAGRAM: "Instagram", FACEBOOK: "Facebook" };

/**
 * Los agentes de un negocio desde la plataforma (gobierno de herramientas, fase 4):
 * sus propiedades, sus herramientas y la herencia de los que ya existian.
 *
 * Aparte de "Herramientas de agentes" (la disponibilidad del negocio) y de
 * "Asistente" (el asistente interno del equipo): son tres configuraciones.
 *
 * Las propiedades del agente se ven y no se editan aqui: se editan en /agentes,
 * que es su pantalla. Lo que si se cambia desde aqui son sus herramientas, con
 * las mismas reglas que en /agentes. La herencia nunca se ejecuta sola: vista
 * previa y confirmacion. Desde la fase 5, en un negocio GOBERNADO estas
 * asignaciones son las que reciben los agentes; el detalle de cada uno ensena
 * como se resuelven hoy.
 */
export function AgentesTab({
  businessId,
  inicial,
  herencia: herenciaInicial,
  acciones = POR_DEFECTO,
  modo = null,
}: {
  businessId: string;
  inicial: PlatformAgentSummary[];
  herencia: AgentsInheritancePreview | null;
  acciones?: Acciones;
  /** El modo de gobierno del negocio; null si no se pudo leer. */
  modo?: AgentGovernanceMode | null;
}) {
  const router = useRouter();
  const [agentes, setAgentes] = useState(inicial);
  const [herencia, setHerencia] = useState(herenciaInicial);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [heredando, setHeredando] = useState(false);

  async function refrescar() {
    const [lista, previa] = await Promise.all([acciones.recargarLista(businessId), acciones.vistaPrevia(businessId)]);
    if (lista.ok) setAgentes(lista.valor);
    if (previa.ok) setHerencia(previa.valor);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <AvisoDeTransicion modo={modo} />

      {herencia && (
        <PanelDeHerencia herencia={herencia} onRevisar={() => setHeredando(true)} />
      )}

      {agentes.length === 0 ? (
        <EmptyState icon={Bot} title="Este negocio no tiene agentes" description="Los crea el negocio en /agentes." />
      ) : (
        <div className="rounded-xl border border-border">
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Agente</TableHeaderCell>
                <TableHeaderCell>Canal</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell>Respuesta</TableHeaderCell>
                <TableHeaderCell>Herramientas</TableHeaderCell>
                <TableHeaderCell>Herencia</TableHeaderCell>
                <TableHeaderCell>
                  <span className="sr-only">Acciones</span>
                </TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {agentes.map((a) => {
                const situacion = SITUACION[a.tools.inheritance];
                return (
                  <TableRow key={a.id} data-agente={a.id}>
                    <TableCell className="min-w-48 py-3">
                      <p className="font-medium">{a.name}</p>
                      {a.role && <p className="text-xs text-muted-foreground">{a.role}</p>}
                    </TableCell>
                    <TableCell className="py-3 text-muted-foreground">{a.channel ? CANAL[a.channel] : "Todos"}</TableCell>
                    <TableCell className="py-3">
                      <Badge variant={a.enabled ? "success" : "neutral"}>{a.enabled ? "Activo" : "Desactivado"}</Badge>
                    </TableCell>
                    <TableCell className="py-3 text-muted-foreground">
                      {a.autoReply ? "Responde solo" : "Solo sugiere"}
                    </TableCell>
                    <TableCell className="py-3 tabular-nums">
                      {a.tools.assigned}
                      {a.tools.inheritedToReview > 0 && (
                        <span className="ml-1 text-xs text-muted-foreground">({a.tools.inheritedToReview} sin revisar)</span>
                      )}
                    </TableCell>
                    <TableCell className="py-3">
                      <Badge variant={situacion.variante} className="whitespace-nowrap">
                        {situacion.titulo}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => setAbierto(a.id)} aria-label={`Ver ${a.name}`}>
                        Ver
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {abierto && (
        <DetalleDelAgente
          businessId={businessId}
          agentId={abierto}
          acciones={acciones}
          onClose={() => setAbierto(null)}
          onCambio={() => void refrescar()}
        />
      )}

      {heredando && (
        <DialogoDeHerencia
          businessId={businessId}
          acciones={acciones}
          onClose={() => setHeredando(false)}
          onHecha={(r) => {
            setHerencia(r.after);
            const completadas = r.agents.filter((x) => x.result === "COMPLETADA").length;
            toast.success(completadas === 0 ? "No habia agentes pendientes" : `Herencia completada en ${completadas} agentes`);
            void refrescar();
          }}
        />
      )}
    </div>
  );
}

function Cifra({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <div className="rounded-lg border border-border p-2.5">
      <dt className="text-[11px] text-muted-foreground">{titulo}</dt>
      <dd className="text-lg font-semibold tabular-nums">{valor}</dd>
    </div>
  );
}

function PanelDeHerencia({ herencia, onRevisar }: { herencia: AgentsInheritancePreview; onRevisar: () => void }) {
  const c = herencia.counts;
  const negocio = HERENCIA[herencia.businessInheritance.status];
  const negocioListo = herencia.businessInheritance.status === "COMPLETA";
  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Herencia de los agentes">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-medium">
            Herencia de los agentes <span className="font-mono text-xs text-muted-foreground">{herencia.version}</span>
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            A cada agente que ya existia se le incorporan como heredadas las {herencia.tools.length} herramientas
            manuales opcionales historicas, para que el gobierno nuevo no le quite nada.
          </p>
        </div>
        {herencia.applicable && (
          <Button type="button" size="sm" variant={c.pending + c.incomplete > 0 ? "primary" : "outline"} onClick={onRevisar}>
            {c.pending + c.incomplete > 0 ? "Revisar y preparar la herencia" : "Ver la herencia"}
          </Button>
        )}
      </div>

      {!herencia.applicable ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Este negocio se creo con el gobierno de herramientas: sus agentes no heredan nada.
        </p>
      ) : (
        <>
          <dl className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <Cifra titulo="Agentes" valor={c.total} />
            <Cifra titulo="Con herencia" valor={c.complete} />
            <Cifra titulo="Pendientes" valor={c.pending} />
            <Cifra titulo="Incompletos" valor={c.incomplete} />
            <Cifra titulo="Nuevos" valor={c.newAgents} />
            <Cifra titulo="Bloqueados" valor={c.blocked} />
          </dl>
          {!negocioListo && (
            <Alert variant="warning" title="Primero, la disponibilidad del negocio" className="mt-3">
              La herencia de herramientas del negocio esta {negocio.titulo.toLowerCase()}. Preparala en la pestana
              Herramientas de agentes; despues se puede preparar la de sus agentes.
            </Alert>
          )}
          {herencia.blocks.length > 0 && (
            <Alert variant="error" title="Faltan herramientas historicas" className="mt-3">
              <p>Mientras falte alguna, la herencia de los agentes no se completa:</p>
              <ul className="mt-1 list-disc pl-5" aria-label="Herramientas que faltan">
                {herencia.blocks.map((b) => (
                  <li key={b.key}>
                    <span className="font-mono">{b.key}</span>: {BLOQUEO[b.reason]}
                  </li>
                ))}
              </ul>
            </Alert>
          )}
        </>
      )}
    </section>
  );
}

function DialogoDeHerencia({
  businessId,
  acciones,
  onClose,
  onHecha,
}: {
  businessId: string;
  acciones: Acciones;
  onClose: () => void;
  onHecha: (r: AgentsInheritanceResult) => void;
}) {
  const [plan, setPlan] = useState<AgentsInheritancePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);
  const [resultado, setResultado] = useState<AgentsInheritanceResult | null>(null);

  useEffect(() => {
    let vigente = true;
    acciones.vistaPrevia(businessId).then((r) => {
      if (!vigente) return;
      if (r.ok) setPlan(r.valor);
      else setError(r.mensaje);
    });
    return () => {
      vigente = false;
    };
  }, [acciones, businessId]);

  const pendientes = plan ? plan.agents.filter((a) => a.status === "PENDIENTE" || a.status === "INCOMPLETA") : [];
  const puede = plan !== null && plan.ready && pendientes.length > 0 && resultado === null;

  async function preparar() {
    setPreparando(true);
    setError(null);
    const r = await acciones.heredar(businessId);
    setPreparando(false);
    if (!r.ok) {
      setError(r.mensaje);
      return;
    }
    setResultado(r.valor);
    onHecha(r.valor);
  }

  return (
    <Dialog
      title="Herencia de los agentes"
      description={plan ? `Version ${plan.version}` : undefined}
      onClose={() => {
        if (!preparando) onClose();
      }}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={preparando}>
            {puede ? "Cancelar" : "Cerrar"}
          </Button>
          {puede && (
            <Button onClick={preparar} loading={preparando}>
              Preparar la herencia de {pendientes.length === 1 ? "1 agente" : `${pendientes.length} agentes`}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4 text-sm">
        {error && (
          <Alert variant="error" title="No se pudo">
            {error}
          </Alert>
        )}
        {resultado ? (
          <ul className="space-y-1" aria-label="Resultado por agente">
            {resultado.agents.map((a) => (
              <li key={a.agentId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                <span className="font-medium">{a.name}</span>
                <span className="text-xs text-muted-foreground">
                  {RESULTADO[a.result]}
                  {a.result === "COMPLETADA" && `: ${a.added.length} incorporadas`}
                </span>
              </li>
            ))}
          </ul>
        ) : plan === null ? (
          !error && <p className="text-muted-foreground">Calculando lo que se heredaria...</p>
        ) : (
          <>
            <p className="text-muted-foreground">
              Cada agente pendiente recibe como heredadas las herramientas historicas que todavia no tiene. No se toca
              lo que ya tiene asignado, no se agregan herramientas publicadas despues, no se rehabilita nada en el
              negocio y cada agente se hace entero o no se hace: se puede repetir sin duplicar.
            </p>
            {plan.blocks.length > 0 && (
              <Alert variant="error" title="No se puede completar">
                Faltan herramientas historicas: {plan.blocks.map((b) => `${b.key} (${BLOQUEO[b.reason]})`).join(", ")}.
              </Alert>
            )}
            <ul className="space-y-1" aria-label="Agentes en la herencia">
              {plan.agents.map((a) => (
                <li key={a.agentId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                  <span className="font-medium">{a.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {SITUACION[a.status].titulo}
                    {a.toAdd.length > 0 && `: se le incorporan ${a.toAdd.length}`}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Dialog>
  );
}

/**
 * Un agente: sus propiedades (de solo lectura aqui) y sus herramientas, que si se
 * cambian desde este espacio con las reglas de siempre.
 */
function DetalleDelAgente({
  businessId,
  agentId,
  acciones,
  onClose,
  onCambio,
}: {
  businessId: string;
  agentId: string;
  acciones: Acciones;
  onClose: () => void;
  onCambio: () => void;
}) {
  const [ficha, setFicha] = useState<PlatformAgentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [heredando, setHeredando] = useState(false);
  const [registrando, setRegistrando] = useState(false);

  const cargar = useCallback(async () => {
    const r = await acciones.ficha(businessId, agentId);
    if (r.ok) setFicha(r.valor);
    else setError(r.mensaje);
  }, [acciones, businessId, agentId]);

  useEffect(() => {
    let vigente = true;
    acciones.ficha(businessId, agentId).then((r) => {
      if (!vigente) return;
      if (r.ok) setFicha(r.valor);
      else setError(r.mensaje);
    });
    return () => {
      vigente = false;
    };
  }, [acciones, businessId, agentId]);

  const recargarHerramientas = useCallback(
    () => acciones.herramientas(businessId, agentId),
    [acciones, businessId, agentId],
  );

  async function heredarEste() {
    setHeredando(true);
    const r = await acciones.heredar(businessId, agentId);
    setHeredando(false);
    if (!r.ok) {
      setError(r.mensaje);
      return;
    }
    toast.success(`${ficha?.agent.name ?? "El agente"}: ${RESULTADO[r.valor.agents[0]?.result ?? "YA_ESTABA"]}`);
    setFicha(null);
    await cargar();
    onCambio();
  }

  async function registrarEste() {
    if (!acciones.registrarComoNuevo) return;
    setRegistrando(true);
    const r = await acciones.registrarComoNuevo(businessId, agentId);
    setRegistrando(false);
    if (!r.ok) {
      setError(r.mensaje);
      return;
    }
    toast.success(`${ficha?.agent.name ?? "El agente"}: registrado como nuevo`);
    setFicha(null);
    await cargar();
    onCambio();
  }

  const a = ficha?.agent;
  return (
    <Dialog title={a?.name ?? "Agente"} description={a?.role ?? undefined} onClose={onClose} size="xl">
      {error && (
        <Alert variant="error" title="No se pudo" className="mb-4">
          {error}
        </Alert>
      )}
      {!ficha || !a ? (
        !error && <p className="text-sm text-muted-foreground">Cargando el agente...</p>
      ) : (
        <div className="space-y-6">
          <section className="space-y-2" aria-label="Propiedades">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Propiedades</h3>
              <span className="text-xs text-muted-foreground">Solo lectura: se editan en /agentes del negocio</span>
            </div>
            <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[12rem_1fr]">
              <dt className="text-muted-foreground">Canal</dt>
              <dd>{a.channel ? CANAL[a.channel] : "Todos"}</dd>
              <dt className="text-muted-foreground">Estado</dt>
              <dd>{a.enabled ? "Activo" : "Desactivado"}{a.reception ? " · Recepcion" : ""}</dd>
              <dt className="text-muted-foreground">Respuesta automatica</dt>
              <dd>{a.autoReply ? "Responde solo" : "Solo sugiere: un asesor decide"}</dd>
              <dt className="text-muted-foreground">Temas</dt>
              <dd>{a.topics || "Sin temas"}</dd>
              <dt className="text-muted-foreground">Atencion</dt>
              <dd>
                Tono {a.tone?.toLowerCase() ?? "-"}
                {a.addressForm ? ` · ${a.addressForm === "TUTEO" ? "de tu" : "de usted"}` : ""}
                {a.salesMode ? ` · venta ${a.salesMode.toLowerCase()}` : ""}
              </dd>
              <dt className="text-muted-foreground">Presentacion de productos</dt>
              <dd>{a.productPresentation ?? "La de siempre"}</dd>
              <dt className="text-muted-foreground">Manual</dt>
              <dd>{a.instructionsLength > 0 ? `${a.instructionsLength.toLocaleString("es-CO")} caracteres` : "Sin manual"}</dd>
              <dt className="text-muted-foreground">Seguimiento</dt>
              <dd>
                {a.followUp
                  ? `Aviso ${a.followUp.reminder.toLowerCase()} · despedida ${a.followUp.farewell.toLowerCase()}${a.followUp.customTexts ? " · textos propios" : ""}`
                  : "No se pudo leer"}
              </dd>
              <dt className="text-muted-foreground">Datos que recopila</dt>
              <dd>
                {a.dataFields.length === 0
                  ? "Ninguno"
                  : a.dataFields.map((d) => `${d.label}${d.required ? "" : " (opcional)"}${d.enabled ? "" : " (apagado)"}`).join(", ")}
              </dd>
              <dt className="text-muted-foreground">Documentos</dt>
              <dd>
                Usa {a.documents.used} ({a.documents.exclusive} solo suyos), {a.documents.sendable} enviables
              </dd>
            </dl>
          </section>

          <section className="space-y-3" aria-label="Herramientas asignadas">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">Herramientas asignadas</h3>
              {(ficha.tools.inheritance === "PENDIENTE" || ficha.tools.inheritance === "INCOMPLETA") && (
                <Button size="sm" onClick={heredarEste} loading={heredando}>
                  Preparar su herencia
                </Button>
              )}
              {ficha.tools.inheritance === "NO_APLICA" && acciones.registrarComoNuevo && (
                <Button size="sm" onClick={registrarEste} loading={registrando}>
                  Registrar como nuevo
                </Button>
              )}
            </div>
            {ficha.tools.inheritance === "NO_APLICA" && (
              <Alert variant="warning" title="Agente sin marca">
                Su negocio esta GOBERNADO y este agente no tiene marca de herencia ni de alta: puede venir de un
                backend anterior. Mientras no se registre como nuevo recibe solo la obligatoria, y sus herramientas
                no se pueden cambiar.
              </Alert>
            )}
            <EditorDeHerramientasDelAgente
              key={ficha.tools.version}
              inicial={ficha.tools}
              guardar={(c) => acciones.guardar(businessId, agentId, c)}
              recargar={recargarHerramientas}
              puedeEditar
              onGuardado={onCambio}
            />
          </section>

          {acciones.resolucion && (
            <ResolucionDelAgente businessId={businessId} agentId={agentId} cargar={acciones.resolucion} />
          )}
        </div>
      )}
    </Dialog>
  );
}

const FUENTE: Record<AgentToolResolution["effectiveSource"], string> = {
  LEGADO: "el reparto de siempre",
  GOBERNADO: "el gobierno",
  CERRADO: "solo la obligatoria (no se pudo leer el gobierno)",
};

/**
 * Como se resuelven hoy las herramientas de este agente (fase 5): lo que recibe,
 * de donde sale, y para cada herramienta de clientes lo que diria el gobierno.
 * Se calcula al pedirlo y no escribe nada.
 */
function ResolucionDelAgente({
  businessId,
  agentId,
  cargar,
}: {
  businessId: string;
  agentId: string;
  cargar: (businessId: string, agentId: string) => Promise<ResultadoDePlataforma<AgentToolResolution>>;
}) {
  const [r, setR] = useState<AgentToolResolution | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [calculando, setCalculando] = useState(false);

  async function calcular() {
    setCalculando(true);
    const x = await cargar(businessId, agentId);
    setCalculando(false);
    if (x.ok) {
      setR(x.valor);
      setError(null);
    } else {
      setError(x.mensaje);
    }
  }

  return (
    <section className="space-y-3" aria-label="Resolucion de herramientas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Como se resuelven sus herramientas</h3>
        <Button size="sm" variant="outline" onClick={() => void calcular()} loading={calculando}>
          {r ? "Volver a calcular" : "Calcular"}
        </Button>
      </div>
      {error && (
        <Alert variant="error" title="No se pudo">
          {error}
        </Alert>
      )}
      {r && (
        <>
          <p className="text-sm text-muted-foreground">
            Modo {r.mode}: hoy recibe {r.effective.length} herramienta(s), por {FUENTE[r.effectiveSource]}.
            {r.differences.length > 0
              ? ` En GOBERNADO cambiarian ${r.differences.length}.`
              : " En GOBERNADO recibiria lo mismo."}
            {!r.eligible && " Su herencia no esta completa: en GOBERNADO solo tendria la obligatoria."}
          </p>
          {r.error && (
            <Alert variant="warning" title="No se pudo calcular lo gobernado">
              {r.error}
            </Alert>
          )}
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Herramienta</TableHeaderCell>
                <TableHeaderCell>Hoy</TableHeaderCell>
                <TableHeaderCell>En GOBERNADO</TableHeaderCell>
                <TableHeaderCell>Modulo</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {r.decisions.map((d) => (
                <TableRow key={d.key} data-decision={d.key}>
                  <TableCell className="py-2">
                    <p className="font-medium">{d.label}</p>
                    <p className="text-xs text-muted-foreground">{d.provenance.toLowerCase().replaceAll("_", " ")}</p>
                  </TableCell>
                  <TableCell className="py-2">{r.effective.includes(d.key) ? "Si" : "No"}</TableCell>
                  <TableCell className="py-2">
                    {d.delivered ? (
                      <Badge variant="success">La recibe</Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">{d.exclusion ? EXCLUSION[d.exclusion] : "No"}</span>
                    )}
                  </TableCell>
                  <TableCell className="py-2 text-xs text-muted-foreground">
                    {d.module ? MODULO[d.module] : "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </section>
  );
}
