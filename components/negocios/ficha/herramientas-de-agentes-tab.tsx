"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Lock, Wrench } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import type { ResultadoDePlataforma } from "@/lib/actions/campanas-de-la-plataforma";
import {
  guardarHerramientasDelNegocioAction,
  herramientasDelNegocioAction,
  prepararLaHerenciaAction,
  vistaPreviaDeLaHerenciaAction,
} from "@/lib/actions/herramientas-del-negocio";
import { MODO } from "@/lib/herramientas-de-la-plataforma";
import {
  AVISO_DEL_NEGOCIO,
  HERENCIA,
  MODO_DE_GOBIERNO,
  OMISION,
  aDeshabilitar,
  agrupar,
  cuerpoDeLaSeleccion,
  hayCambios,
  insignias,
  marcada,
  seleccionGuardada,
} from "@/lib/herramientas-del-negocio";
import { ocultasPorModulo } from "@/lib/herramientas-del-agente";
import { AvisoDeTransicion } from "@/components/agentes/herramientas-del-agente";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { GobiernoDelNegocio } from "./gobierno-del-negocio";
import type {
  GovernancePreparation,
  AgentToolCategory,
  AgentToolInheritancePlan,
  AgentToolInheritanceResult,
  BusinessAgentTool,
  BusinessAgentTools,
  BusinessAgentToolsInput,
} from "@/types";

type Guardar = (businessId: string, input: BusinessAgentToolsInput) => Promise<ResultadoDePlataforma<BusinessAgentTools>>;
type Recargar = (businessId: string) => Promise<ResultadoDePlataforma<BusinessAgentTools>>;
type VistaPrevia = (businessId: string) => Promise<ResultadoDePlataforma<AgentToolInheritancePlan>>;
type Heredar = (
  businessId: string,
) => Promise<ResultadoDePlataforma<{ resultado: AgentToolInheritanceResult; ficha: BusinessAgentTools }>>;

/**
 * Que herramientas del catalogo tiene disponibles cada negocio para sus agentes
 * de CLIENTES. Solo la plataforma lo decide; el negocio no ve esta pestana.
 *
 * <h3>No es la pestana "Asistente"</h3>
 *
 * Aquella decide las herramientas del asistente interno del equipo y tiene su
 * propia tabla. Esta no la toca, ni al reves.
 *
 * <h3>En esta fase no cambia lo que reciben los agentes</h3>
 *
 * Y la pantalla lo dice arriba. Lo que se guarda aqui queda decidido para
 * cuando se active el gobierno nuevo; hasta entonces los agentes siguen con su
 * reparto de siempre, sea el negocio LEGADO o GOBERNADO.
 *
 * <h3>Tres cosas distintas</h3>
 *
 * La disponibilidad (la casilla), el modulo que pide la herramienta (un aviso:
 * nada se deshabilita solo porque el modulo este apagado) y las condiciones
 * funcionales de hoy (otro aviso). La casilla solo cambia la primera.
 *
 * <h3>Una herramienta, varias categorias</h3>
 *
 * Sale en cada una de sus categorias y es la misma: marcarla en una la marca en
 * las demas, porque el estado es uno solo (la seleccion por clave).
 *
 * <b>Se guarda con un boton</b>, y deshabilitar pide confirmacion con la lista
 * de lo que se apaga: quitarle a un negocio una herramienta no puede pasar por
 * un clic de paso.
 */
export function HerramientasDeAgentesTab({
  businessId,
  inicial,
  categorias,
  guardar = guardarHerramientasDelNegocioAction,
  recargar = herramientasDelNegocioAction,
  vistaPrevia = vistaPreviaDeLaHerenciaAction,
  heredar = prepararLaHerenciaAction,
  gobierno,
}: {
  businessId: string;
  inicial: BusinessAgentTools;
  categorias: AgentToolCategory[];
  /** El modo y sus requisitos (fase 5); null si no se pudo leer, sin pasar si la pantalla no lo pide. */
  gobierno?: GovernancePreparation | null;
  guardar?: Guardar;
  recargar?: Recargar;
  vistaPrevia?: VistaPrevia;
  heredar?: Heredar;
}) {
  const router = useRouter();
  const [ficha, setFicha] = useState(inicial);
  const [seleccion, setSeleccion] = useState<string[]>(() => seleccionGuardada(inicial));
  const [guardando, setGuardando] = useState(false);
  const [recargando, setRecargando] = useState(false);
  const [error, setError] = useState<{ mensaje: string; conflicto: boolean } | null>(null);
  const [confirmar, setConfirmar] = useState<BusinessAgentTool[] | null>(null);
  const [herenciaAbierta, setHerenciaAbierta] = useState(false);

  const grupos = useMemo(() => agrupar(ficha.tools, categorias), [ficha.tools, categorias]);
  const cambios = hayCambios(ficha, seleccion);
  const bloqueada = !ficha.editable || guardando || recargando;

  function aplicar(nueva: BusinessAgentTools) {
    setFicha(nueva);
    setSeleccion(seleccionGuardada(nueva));
  }

  function alternar(clave: string) {
    setError(null);
    setSeleccion((antes) => (antes.includes(clave) ? antes.filter((k) => k !== clave) : [...antes, clave]));
  }

  async function enviar() {
    setConfirmar(null);
    setGuardando(true);
    setError(null);
    const r = await guardar(businessId, { version: ficha.version, tools: cuerpoDeLaSeleccion(ficha, seleccion) });
    setGuardando(false);
    if (!r.ok) {
      setError({ mensaje: r.mensaje, conflicto: r.conflicto === true });
      return;
    }
    // Se pinta lo que devolvio el servidor, no lo que se pidio.
    aplicar(r.valor);
    toast.success("Herramientas de agentes guardadas");
    router.refresh();
  }

  function pedirGuardar() {
    const fuera = aDeshabilitar(ficha, seleccion);
    if (fuera.length > 0) setConfirmar(fuera);
    else void enviar();
  }

  async function recargarFicha() {
    setRecargando(true);
    const r = await recargar(businessId);
    setRecargando(false);
    if (!r.ok) {
      setError({ mensaje: r.mensaje, conflicto: false });
      return;
    }
    aplicar(r.valor);
    setError(null);
    router.refresh();
  }

  const modo = MODO_DE_GOBIERNO[ficha.mode];
  const herencia = HERENCIA[ficha.inheritance.status];
  const r = ficha.summary;
  const herenciaPendiente =
    ficha.mode !== "GOBERNADO" && ficha.inheritance.status !== "COMPLETA" && ficha.inheritance.status !== "NO_APLICA";
  const ocultas = ocultasPorModulo(ficha.hiddenForInactiveModules ?? 0);

  return (
    <div className="space-y-6">
      <AvisoDeTransicion modo={ficha.mode} />

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Resumen">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-medium">Herramientas de los agentes de clientes</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{ficha.businessName}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={ficha.mode === "LEGADO" ? "warning" : "neutral"} data-modo={ficha.mode}>
              Modo {modo.titulo.toUpperCase()}
            </Badge>
            <Badge variant={herencia.variante}>Herencia: {herencia.titulo}</Badge>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {modo.detalle}
          {!ficha.modeExplicit && " Es el modo por defecto: este negocio no tiene una configuracion de gobierno propia."}
        </p>

        {/* Sin la herencia, las cifras serian ausencia de filas y no capacidades: no se ensenan. */}
        {herenciaPendiente ? (
          <p className="mt-4 text-sm font-medium" data-resumen-pendiente>
            Herencia pendiente de preparacion
          </p>
        ) : (
          <dl className="mt-4 grid gap-3 sm:grid-cols-3 xl:grid-cols-6" data-resumen>
            <Cifra titulo="Habilitadas" valor={r.enabled} />
            <Cifra titulo="Deshabilitadas" valor={r.disabled} />
            <Cifra titulo="No habilitadas" valor={r.notConfigured} />
            <Cifra titulo="Heredadas" valor={r.inherited} />
            <Cifra titulo="Heredadas por revisar" valor={r.inheritedToReview} />
            <Cifra titulo="Obligatorias" valor={r.mandatory} />
          </dl>
        )}
        {ocultas && (
          <p className="mt-3 text-xs text-muted-foreground" data-ocultas>
            {ocultas}
          </p>
        )}
      </section>

      {gobierno !== undefined && <GobiernoDelNegocio businessId={businessId} inicial={gobierno} />}

      <PanelDeHerencia ficha={ficha} onAbrir={() => setHerenciaAbierta(true)} />

      {ficha.tools.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No hay herramientas publicadas"
          description="Cuando el catalogo publique herramientas para los agentes de clientes, apareceran aqui."
        />
      ) : (
        <section className="space-y-4" aria-label="Herramientas por categoria">
          {!ficha.editable && ficha.inheritance.status !== "NO_APLICA" && (
            <Alert variant="info" title="Primero, la herencia">
              Para editar las herramientas de este negocio hay que preparar antes su herencia historica. Asi ninguna
              herramienta que se deshabilite aqui vuelve a aparecer habilitada al heredar.
            </Alert>
          )}

          {grupos.map((g) => (
            <div key={g.categoria.key} className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <h3 className="text-sm font-medium">
                {g.categoria.label}
                <span className="ml-2 text-xs font-normal text-muted-foreground">{g.herramientas.length}</span>
              </h3>
              <ul className="mt-3 space-y-2">
                {g.herramientas.map((h) => (
                  <Fila
                    key={h.key}
                    h={h}
                    categoria={g.categoria.label}
                    marcada={marcada(h, seleccion)}
                    bloqueada={bloqueada}
                    onAlternar={() => alternar(h.key)}
                  />
                ))}
              </ul>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-end gap-3">
            {cambios && !guardando && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSeleccion(seleccionGuardada(ficha));
                  setError(null);
                }}
              >
                Descartar
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={!cambios || bloqueada}
              loading={guardando}
              onClick={pedirGuardar}
            >
              Guardar cambios
            </Button>
          </div>

          {error && (
            <Alert variant="error" title="No se guardaron los cambios">
              <p>{error.mensaje}</p>
              {error.conflicto && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="mt-2"
                  onClick={recargarFicha}
                  loading={recargando}
                >
                  Recargar la ficha
                </Button>
              )}
            </Alert>
          )}
        </section>
      )}

      <p className="px-1 text-xs text-subtle">
        Cada cambio queda en el registro del negocio, firmado por el superadministrador que lo hizo. Esta pestana no
        cambia las herramientas del asistente interno del equipo (pestana Asistente).
      </p>

      {confirmar && (
        <Dialog
          title="Deshabilitar herramientas"
          description={`${ficha.businessName}: ${confirmar.length === 1 ? "1 herramienta" : `${confirmar.length} herramientas`}`}
          onClose={() => setConfirmar(null)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmar(null)}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={() => void enviar()}>
                Deshabilitar y guardar
              </Button>
            </div>
          }
        >
          <div className="space-y-3 text-sm">
            <p>Estas herramientas quedaran deshabilitadas para los agentes de clientes de este negocio:</p>
            <ul className="list-disc space-y-1 pl-5" aria-label="Herramientas a deshabilitar">
              {confirmar.map((h) => (
                <li key={h.key}>
                  {h.label} <span className="font-mono text-xs text-muted-foreground">{h.key}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              En esta fase no cambia lo que reciben los agentes: queda decidido para cuando se active el gobierno
              nuevo. Se puede volver a habilitar en cualquier momento.
            </p>
          </div>
        </Dialog>
      )}

      {herenciaAbierta && (
        <DialogoDeHerencia
          businessId={businessId}
          ficha={ficha}
          vistaPrevia={vistaPrevia}
          heredar={heredar}
          onClose={() => setHerenciaAbierta(false)}
          onPreparada={(resultado, nueva) => {
            aplicar(nueva);
            setError(null);
            toast.success(
              resultado.added.length === 0
                ? "La herencia ya estaba preparada: no se incorporo nada"
                : `Herencia preparada: ${resultado.added.length} incorporadas`,
            );
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function Cifra({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <dt className="text-xs text-muted-foreground">{titulo}</dt>
      <dd className="text-xl font-semibold tabular-nums">{valor}</dd>
    </div>
  );
}

function PanelDeHerencia({ ficha, onAbrir }: { ficha: BusinessAgentTools; onAbrir: () => void }) {
  const { status, version, pending } = ficha.inheritance;
  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Herencia historica">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="text-sm font-medium">
            Herencia historica <span className="font-mono text-xs text-muted-foreground">{version}</span>
          </h2>
          <p className="text-xs text-muted-foreground">
            {status === "NO_APLICA" &&
              "Este negocio nacio con el gobierno nuevo: no hereda las herramientas historicas."}
            {status === "PENDIENTE" &&
              `Todavia no se preparo. Incorporaria ${pending.length} herramientas del reparto historico, ` +
                "habilitadas y marcadas como heredadas."}
            {status === "PARCIAL" &&
              `Le faltan ${pending.length} herramientas historicas por incorporar. Lo que ya tiene configurado no se ` +
                "toca."}
            {status === "COMPLETA" && "Preparada: tiene todas las herramientas historicas que aplican."}
          </p>
        </div>
        {status !== "NO_APLICA" && (
          <Button type="button" size="sm" variant={status === "COMPLETA" ? "outline" : "primary"} onClick={onAbrir}>
            {status === "COMPLETA" ? "Ver la herencia" : "Revisar y preparar la herencia"}
          </Button>
        )}
      </div>
    </section>
  );
}

function Fila({
  h,
  categoria,
  marcada,
  bloqueada,
  onAlternar,
}: {
  h: BusinessAgentTool;
  categoria: string;
  marcada: boolean;
  bloqueada: boolean;
  onAlternar: () => void;
}) {
  const desactivada = bloqueada || !h.editable;
  const pendiente = h.editable && marcada !== h.enabled;
  return (
    <li data-herramienta={h.key} data-categoria={categoria}>
      <label
        className={cn(
          "flex items-start gap-3 rounded-lg border px-3 py-3 transition-colors",
          marcada ? "border-primary/30 bg-primary/5" : "border-border",
          desactivada ? "cursor-default" : "cursor-pointer hover:bg-accent",
        )}
      >
        <Checkbox
          className="mt-0.5"
          checked={marcada}
          disabled={desactivada}
          onChange={onAlternar}
          aria-label={`${h.label} (${categoria})`}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
            {h.label}
            {insignias(h).map((i) => (
              <Badge key={i.clave} variant={i.variante} className="whitespace-nowrap" data-insignia={i.clave}>
                {i.clave === "obligatoria" && <Lock className="size-3" aria-hidden />}
                {i.texto}
              </Badge>
            ))}
          </span>
          {h.description && <span className="mt-0.5 block text-xs text-muted-foreground">{h.description}</span>}
          <span className="block font-mono text-[11px] text-subtle">{h.key}</span>
          {h.mandatory && (
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              Es la salida de todo agente cuando no puede resolver algo: no se puede deshabilitar.
            </span>
          )}
          {h.assignmentMode === "POR_CONFIGURACION_DEL_AGENTE" && (
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              {MODO.POR_CONFIGURACION_DEL_AGENTE.detalle}
            </span>
          )}
          {h.conditionsToday === false && (
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              Actualmente no cumple las condiciones necesarias. Es un aviso: no cambia su disponibilidad.
            </span>
          )}
          {h.warnings.length > 0 && (
            <span className="mt-1 block space-y-0.5">
              {h.warnings.map((w) => (
                <span key={w} className="flex items-center gap-1 text-xs text-[var(--warning,#b45309)]">
                  <AlertTriangle className="size-3 shrink-0" aria-hidden />
                  {AVISO_DEL_NEGOCIO[w]}
                </span>
              ))}
            </span>
          )}
          {pendiente && (
            <span className="mt-1 block text-xs font-medium" data-pendiente>
              {marcada ? "Se habilitara al guardar" : "Se deshabilitara al guardar"}
            </span>
          )}
        </span>
      </label>
    </li>
  );
}

/**
 * La vista previa de la herencia y su confirmacion. Se calcula al abrir, sin
 * escribir nada; preparar es repetible y no toca lo que ya tiene fila.
 */
function DialogoDeHerencia({
  businessId,
  ficha,
  vistaPrevia,
  heredar,
  onClose,
  onPreparada,
}: {
  businessId: string;
  ficha: BusinessAgentTools;
  vistaPrevia: VistaPrevia;
  heredar: Heredar;
  onClose: () => void;
  onPreparada: (resultado: AgentToolInheritanceResult, ficha: BusinessAgentTools) => void;
}) {
  const [plan, setPlan] = useState<AgentToolInheritancePlan | null>(null);
  const [errorDelPlan, setErrorDelPlan] = useState<string | null>(null);
  const [preparando, setPreparando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    vistaPrevia(businessId).then((r) => {
      if (!vigente) return;
      if (r.ok) setPlan(r.valor);
      else setErrorDelPlan(r.mensaje);
    });
    return () => {
      vigente = false;
    };
  }, [vistaPrevia, businessId]);

  const nombre = (clave: string) => ficha.tools.find((h) => h.key === clave)?.label ?? clave;
  const puede = plan !== null && plan.applicable && plan.toAdd.length > 0;

  async function preparar() {
    setPreparando(true);
    setError(null);
    const r = await heredar(businessId);
    setPreparando(false);
    if (!r.ok) {
      setError(r.mensaje);
      return;
    }
    onPreparada(r.valor.resultado, r.valor.ficha);
    onClose();
  }

  return (
    <Dialog
      title="Herencia historica"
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
              Preparar la herencia
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4 text-sm">
        {error && (
          <Alert variant="error" title="No se preparo la herencia">
            {error}
          </Alert>
        )}
        {errorDelPlan ? (
          <Alert variant="error" title="No se pudo calcular">
            {errorDelPlan}
          </Alert>
        ) : plan === null ? (
          <p className="text-muted-foreground">Calculando lo que se heredaria...</p>
        ) : !plan.applicable ? (
          <p className="text-muted-foreground">Este negocio nacio con el gobierno nuevo: no hereda.</p>
        ) : (
          <>
            <p className="text-muted-foreground">
              Se incorporan, habilitadas y marcadas como heredadas, las herramientas historicas que este negocio
              todavia no tiene configuradas. Lo que ya tiene configurado no se toca y no se agrega ninguna publicada
              despues de esta version. Se puede repetir sin duplicar nada.
            </p>
            <Lista
              titulo={`Se incorporan (${plan.toAdd.length})`}
              vacia="Nada: ya tiene todas las que aplican."
              elementos={plan.toAdd.map((k) => ({ clave: k, texto: nombre(k) }))}
            />
            <Lista
              titulo={`Ya estaban configuradas (${plan.alreadyPresent.length})`}
              vacia="Ninguna."
              elementos={plan.alreadyPresent.map((k) => ({ clave: k, texto: nombre(k) }))}
            />
            <Lista
              titulo={`Se omiten (${plan.omitted.length})`}
              vacia="Ninguna."
              elementos={plan.omitted.map((o) => ({ clave: o.key, texto: `${o.key}: ${OMISION[o.reason]}` }))}
            />
          </>
        )}
      </div>
    </Dialog>
  );
}

function Lista({
  titulo,
  vacia,
  elementos,
}: {
  titulo: string;
  vacia: string;
  elementos: { clave: string; texto: string }[];
}) {
  return (
    <section className="space-y-1">
      <h3 className="font-medium">{titulo}</h3>
      {elementos.length === 0 ? (
        <p className="text-muted-foreground">{vacia}</p>
      ) : (
        <ul className="list-disc space-y-0.5 pl-5" aria-label={titulo}>
          {elementos.map((e) => (
            <li key={e.clave}>{e.texto}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
