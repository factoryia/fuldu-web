"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCheck, Lock, Wrench } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import type { ResultadoDePlataforma } from "@/lib/actions/campanas-de-la-plataforma";
import {
  AVISO_DE_HERENCIA_PENDIENTE,
  AVISO_POR_MODO,
  SITUACION,
  deDondeSale,
  diferencias,
  hayCambios,
  heredadasQueSeRetiran,
  insignias,
  marcada,
  ocultasPorModulo,
  sePuedeTocar,
  seleccionGuardada,
} from "@/lib/herramientas-del-agente";
import { AVISO_GOBERNADO } from "@/lib/gobierno-de-herramientas";
import { agrupar } from "@/lib/herramientas-del-negocio";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { AgentGovernanceMode, AgentToolItem, AgentTools, AgentToolsChange } from "@/types";

type Guardar = (cambio: AgentToolsChange) => Promise<ResultadoDePlataforma<AgentTools>>;
type Recargar = () => Promise<ResultadoDePlataforma<AgentTools>>;

/**
 * Lo que pasa hoy con los agentes segun el modo del negocio. En LEGADO y SOMBRA
 * la atencion sigue con el sistema anterior: esta configuracion todavia no manda.
 */
export function AvisoDeTransicion({
  modo,
  herenciaPendiente = false,
}: {
  modo?: AgentGovernanceMode | null;
  /** Si falta preparar la herencia (del negocio o del agente) antes de administrar aqui. */
  herenciaPendiente?: boolean;
}) {
  // Desde la fase 5: en un negocio GOBERNADO estas asignaciones ya mandan.
  if (modo === "GOBERNADO") {
    return (
      <Alert variant="success" title="Gobierno activo">
        {AVISO_GOBERNADO}
      </Alert>
    );
  }
  const aviso = AVISO_POR_MODO[modo === "SOMBRA" ? "SOMBRA" : "LEGADO"];
  return (
    <Alert variant="warning" title={aviso.titulo}>
      <span data-aviso-modo>{aviso.texto}</span>
      {herenciaPendiente && (
        <span className="mt-1 block font-medium" data-herencia-pendiente>
          {AVISO_DE_HERENCIA_PENDIENTE}
        </span>
      )}
    </Alert>
  );
}

/**
 * Las herramientas de un agente por categoria del catalogo.
 *
 * <b>Un estado por herramienta, no por categoria.</b> Una que esta en varias
 * categorias sale en cada una y comparte la casilla: la seleccion es un conjunto
 * de claves que vive en quien usa este componente, asi que marcarla en Agenda la
 * marca en Chats y produce un solo cambio.
 *
 * La obligatoria y las derivadas se ensenan sin casilla que tocar: no se eligen.
 */
export function SelectorDeHerramientas({
  vista,
  seleccion,
  revisar,
  onAlternar,
  onRevisar,
  bloqueado = false,
}: {
  vista: AgentTools;
  seleccion: ReadonlySet<string>;
  /** Heredadas marcadas para revisar (solo en edicion). */
  revisar?: ReadonlySet<string>;
  onAlternar?: (clave: string) => void;
  onRevisar?: (clave: string) => void;
  bloqueado?: boolean;
}) {
  const grupos = useMemo(() => agrupar(vista.tools, vista.categories), [vista.tools, vista.categories]);
  const ocultas = ocultasPorModulo(vista.hiddenForInactiveModules ?? 0);

  if (vista.tools.length === 0) {
    return (
      <EmptyState
        icon={Wrench}
        title="No hay herramientas para elegir"
        description="Cuando la plataforma habilite herramientas para este negocio, apareceran aqui."
      />
    );
  }

  return (
    <div className="space-y-3">
      {ocultas && (
        <p className="text-xs text-muted-foreground" data-ocultas>
          {ocultas}
        </p>
      )}
      {grupos.map((g) => (
        <section key={g.categoria.key} aria-label={g.categoria.label} className="rounded-lg border border-border">
          <h4 className="border-b border-border px-3 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {g.categoria.label}
          </h4>
          <ul className="divide-y divide-border">
            {g.herramientas.map((h) => (
              <Fila
                key={h.key}
                h={h}
                categoria={g.categoria.label}
                marcada={marcada(h, seleccion)}
                aRevisar={revisar?.has(h.key) ?? false}
                bloqueada={bloqueado || !onAlternar || !sePuedeTocar(h)}
                onAlternar={() => onAlternar?.(h.key)}
                onRevisar={onRevisar && h.reviewable && seleccion.has(h.key) ? () => onRevisar(h.key) : undefined}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Fila({
  h,
  categoria,
  marcada: estaMarcada,
  aRevisar,
  bloqueada,
  onAlternar,
  onRevisar,
}: {
  h: AgentToolItem;
  categoria: string;
  marcada: boolean;
  aRevisar: boolean;
  bloqueada: boolean;
  onAlternar: () => void;
  onRevisar?: () => void;
}) {
  const pendiente = !h.mandatory && !h.derived && estaMarcada !== h.assigned;
  return (
    <li data-herramienta={h.key} data-categoria={categoria} className="px-3 py-2.5">
      <div className="flex items-start gap-3">
        <Checkbox
          className="mt-0.5"
          checked={estaMarcada}
          disabled={bloqueada}
          onChange={onAlternar}
          aria-label={`${h.label} (${categoria})`}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
            {h.label}
            {insignias(h).map((i) => (
              <Badge key={i.clave} variant={i.variante} className="whitespace-nowrap" data-insignia={i.clave}>
                {i.clave === "obligatoria" && <Lock className="size-3" aria-hidden />}
                {i.texto}
              </Badge>
            ))}
          </div>
          {h.description && <p className="mt-0.5 text-xs text-muted-foreground">{h.description}</p>}
          {h.derived && <p className="mt-0.5 text-[11px] text-muted-foreground">{deDondeSale(h)}</p>}
          {h.conditionsToday === false && (
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Actualmente no cumple las condiciones necesarias. Es un aviso: no cambia la asignacion.
            </p>
          )}
          {pendiente && (
            <p className="mt-1 text-xs font-medium" data-pendiente>
              {estaMarcada ? "Se agregara al guardar" : "Se retirara al guardar"}
            </p>
          )}
          {onRevisar && (
            <button
              type="button"
              onClick={onRevisar}
              className={cn(
                "mt-1 inline-flex items-center gap-1 text-xs transition-colors",
                aRevisar ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
              aria-pressed={aRevisar}
            >
              <CheckCheck className="size-3.5" aria-hidden />
              {aRevisar ? "Se marcara como revisada al guardar" : "Marcar como revisada"}
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * Las herramientas de un agente que ya existe, para cambiarlas: en /agentes (con
 * los permisos del negocio) y en la ficha de la plataforma. Guarda solo las
 * diferencias, aparte del resto del agente: editar el nombre o el manual nunca
 * las toca. Retirar una heredada pide confirmacion.
 */
export function EditorDeHerramientasDelAgente({
  inicial,
  guardar,
  recargar,
  puedeEditar,
  onGuardado,
}: {
  inicial: AgentTools;
  guardar: Guardar;
  recargar: Recargar;
  /** PUT_HERRAMIENTAS_AGENTE, o la plataforma. Sin el, solo se ve. */
  puedeEditar: boolean;
  onGuardado?: (vista: AgentTools) => void;
}) {
  const [vista, setVista] = useState(inicial);
  const [seleccion, setSeleccion] = useState<Set<string>>(() => seleccionGuardada(inicial));
  const [revisar, setRevisar] = useState<Set<string>>(() => new Set());
  const [guardando, setGuardando] = useState(false);
  const [recargando, setRecargando] = useState(false);
  const [error, setError] = useState<{ mensaje: string; conflicto: boolean } | null>(null);
  const [confirmar, setConfirmar] = useState<AgentToolItem[] | null>(null);

  const cambio = diferencias(vista, seleccion, revisar);
  const cambios = hayCambios(cambio);
  const situacion = SITUACION[vista.inheritance];
  const editable = puedeEditar && vista.editable;
  const herenciaPendiente = vista.inheritance === "PENDIENTE" || vista.inheritance === "INCOMPLETA";

  function aplicar(nueva: AgentTools) {
    setVista(nueva);
    setSeleccion(seleccionGuardada(nueva));
    setRevisar(new Set());
  }

  function alternar(clave: string) {
    setError(null);
    setSeleccion((antes) => {
      const despues = new Set(antes);
      if (despues.has(clave)) despues.delete(clave);
      else despues.add(clave);
      return despues;
    });
  }

  function alternarRevision(clave: string) {
    setRevisar((antes) => {
      const despues = new Set(antes);
      if (despues.has(clave)) despues.delete(clave);
      else despues.add(clave);
      return despues;
    });
  }

  async function enviar() {
    setConfirmar(null);
    setGuardando(true);
    setError(null);
    const r = await guardar(cambio);
    setGuardando(false);
    if (!r.ok) {
      setError({ mensaje: r.mensaje, conflicto: r.conflicto === true });
      return;
    }
    aplicar(r.valor);
    toast.success("Herramientas del agente guardadas");
    onGuardado?.(r.valor);
  }

  function pedirGuardar() {
    const heredadas = heredadasQueSeRetiran(vista, cambio);
    if (heredadas.length > 0) setConfirmar(heredadas);
    else void enviar();
  }

  async function recargarVista() {
    setRecargando(true);
    const r = await recargar();
    setRecargando(false);
    if (!r.ok) {
      setError({ mensaje: r.mensaje, conflicto: false });
      return;
    }
    aplicar(r.valor);
    setError(null);
  }

  const s = vista.summary;
  return (
    <div className="space-y-4">
      <AvisoDeTransicion modo={vista.governanceMode} />

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant={situacion.variante}>{situacion.titulo}</Badge>
        {/* Sin la herencia, los ceros son ausencia de filas, no de capacidades: no se ensenan. */}
        {herenciaPendiente ? (
          <span data-resumen-pendiente>Herencia pendiente de preparacion</span>
        ) : (
          <span data-resumen>
            {s.assigned} asignadas ({s.inherited} heredadas, {s.inheritedToReview} sin revisar,{" "}
            {s.assignedManually} elegidas a mano)
          </span>
        )}
      </div>
      {!vista.editable && <p className="text-xs text-muted-foreground">{situacion.detalle}</p>}

      <SelectorDeHerramientas
        vista={vista}
        seleccion={seleccion}
        revisar={revisar}
        onAlternar={editable ? alternar : undefined}
        onRevisar={editable ? alternarRevision : undefined}
        bloqueado={!editable || guardando || recargando}
      />

      {editable && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {cambios && !guardando && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSeleccion(seleccionGuardada(vista));
                setRevisar(new Set());
                setError(null);
              }}
            >
              Descartar
            </Button>
          )}
          <Button type="button" size="sm" disabled={!cambios || recargando} loading={guardando} onClick={pedirGuardar}>
            Guardar herramientas
          </Button>
        </div>
      )}

      {error && (
        <Alert variant="error" title="No se guardaron las herramientas">
          <p>{error.mensaje}</p>
          {error.conflicto && (
            <Button type="button" size="sm" variant="outline" className="mt-2" onClick={recargarVista} loading={recargando}>
              Recargar
            </Button>
          )}
        </Alert>
      )}

      {confirmar && (
        <Dialog
          title="Retirar herramientas heredadas"
          description={`${vista.agentName ?? "El agente"}: ${confirmar.length === 1 ? "1 herramienta" : `${confirmar.length} herramientas`}`}
          onClose={() => setConfirmar(null)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmar(null)}>
                Cancelar
              </Button>
              <Button variant="destructive" onClick={() => void enviar()}>
                Retirar y guardar
              </Button>
            </div>
          }
        >
          <div className="space-y-3 text-sm">
            <p>
              Son capacidades que el agente tenia antes del gobierno de herramientas. Al retirarlas dejaran de estar
              asignadas:
            </p>
            <ul className="list-disc space-y-1 pl-5" aria-label="Heredadas a retirar">
              {confirmar.map((h) => (
                <li key={h.key}>
                  {h.label} <span className="font-mono text-xs text-muted-foreground">{h.key}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              Se pueden volver a asignar despues, ya como elegidas a mano.{" "}
              {vista.governanceMode === "GOBERNADO"
                ? "Desde el turno siguiente el agente deja de tenerlas."
                : "Mientras el negocio no pase a GOBERNADO, el agente sigue funcionando como hasta ahora."}
            </p>
          </div>
        </Dialog>
      )}
    </div>
  );
}

/**
 * Las herramientas de un agente desde su tarjeta en /agentes: se cargan al
 * abrir, no con la pagina, y se guardan aparte de su configuracion.
 */
export function HerramientasDelAgenteDialog({
  agentName,
  cargar,
  guardar,
  puedeEditar,
  onClose,
}: {
  agentName: string;
  cargar: Recargar;
  guardar: Guardar;
  puedeEditar: boolean;
  onClose: () => void;
}) {
  const [vista, setVista] = useState<AgentTools | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    cargar().then((r) => {
      if (!vigente) return;
      if (r.ok) setVista(r.valor);
      else setError(r.mensaje);
    });
    return () => {
      vigente = false;
    };
  }, [cargar]);

  return (
    <Dialog title={`Herramientas de ${agentName}`} onClose={onClose} size="lg">
      {error ? (
        <Alert variant="error" title="No se pudieron cargar">
          {error}
        </Alert>
      ) : vista === null ? (
        <p className="text-sm text-muted-foreground">Cargando las herramientas...</p>
      ) : (
        <EditorDeHerramientasDelAgente inicial={vista} guardar={guardar} recargar={cargar} puedeEditar={puedeEditar} />
      )}
    </Dialog>
  );
}
