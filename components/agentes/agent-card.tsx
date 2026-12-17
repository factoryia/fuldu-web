"use client";

import { useCallback, useState, useTransition } from "react";
import { ChevronDown, DoorOpen, MessageSquareMore, Power, Trash2, Wrench } from "lucide-react";

import {
  deleteAgentAction,
  setAgentReceptionAction,
  toggleAgentAction,
} from "@/lib/actions/agents";
import {
  cambiarHerramientasDelAgenteAction,
  herramientasDelAgenteAction,
} from "@/lib/actions/herramientas-del-agente";
import { HerramientasDelAgenteDialog } from "./herramientas-del-agente";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AgentFollowUpsDialog, resumenDelSeguimiento } from "./agent-follow-ups-dialog";
import { AgentForm } from "./agent-form";
import { AgentPreviewBox } from "./agent-preview";
import { TONOS } from "./tonos";
import type {
  AgentDataField,
  AgentFollowUps,
  AiAgent,
  AutoCloseSettings,
  DataFieldCatalogEntry,
  DataFieldSuggestion,
} from "@/types";

/**
 * Un agente de la lista, con su editor y su probador desplegables.
 *
 * Todo en la misma tarjeta en vez de una pantalla aparte: configurar un
 * agente es tocar el comportamiento y volver a probar varias veces seguidas, y
 * navegar entre dos pantallas para cada vuelta hace ese ciclo pesado.
 *
 * El seguimiento personalizado (mensajes del cierre y datos que recopila) va
 * en un modal aparte: es lo mas largo del agente y se toca poco, y desplegado
 * junto al editor hacia la tarjeta interminable.
 */
export function AgentCard({
  businessId,
  agent,
  followUps,
  autoClose,
  canEditFollowUps,
  canDataFields,
  canEdit = true,
  canDelete = canEdit,
  dataFields,
  dataCatalog,
  dataSuggestions,
  canTools = { ver: false, editar: false },
}: {
  businessId: string;
  agent: AiAgent;
  /** Sus mensajes del cierre automatico; null si no se pudieron cargar. */
  followUps: AgentFollowUps | null;
  /** El cierre automatico del negocio, para los tiempos y los textos generales. */
  autoClose: AutoCloseSettings | null;
  /** PUT_SEGUIMIENTOS_AGENTE: los mensajes de seguimiento. */
  canEditFollowUps: boolean;
  /** Los datos a recopilar (permisos v2). Sin pasarlo, lo mismo que canEditFollowUps. */
  canDataFields?: { editar: boolean; crear: boolean; quitar: boolean };
  /** PUT_AGENTES (permisos v2): configurar, activar, recepcion y probar. Sin el, solo se ve. */
  canEdit?: boolean;
  /** DELETE_AGENTES. Sin pasarlo, lo mismo que canEdit. */
  canDelete?: boolean;
  /** Los datos que recopila; null si no se pudieron cargar. */
  dataFields: AgentDataField[] | null;
  dataCatalog: DataFieldCatalogEntry[];
  dataSuggestions: DataFieldSuggestion[];
  /**
   * Sus herramientas (gobierno de herramientas, fase 4): GET_HERRAMIENTAS_AGENTE
   * para verlas y PUT_HERRAMIENTAS_AGENTE para cambiarlas. No las da PUT_AGENTES.
   */
  canTools?: { ver: boolean; editar: boolean };
}) {
  const [abierto, setAbierto] = useState(false);
  const [seguimiento, setSeguimiento] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [herramientas, setHerramientas] = useState(false);
  const cargarHerramientas = useCallback(
    () => herramientasDelAgenteAction(businessId, agent.id),
    [businessId, agent.id],
  );
  const [pending, startTransition] = useTransition();

  const tono = TONOS[agent.tone];
  const Icono = tono.icon;
  const resumen = resumenDelSeguimiento(followUps, dataFields);

  return (
    <article className="rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-3 p-5">
        {/* La base fija deja que el resumen se parta en lineas en vez de echar los botones abajo. */}
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-medium">{agent.name}</h3>
            {!agent.enabled && <Badge>Desactivado</Badge>}
            {agent.autoReply ? (
              <Badge variant="success">Responde solo</Badge>
            ) : (
              <Badge variant="neutral">Solo sugiere</Badge>
            )}
            {agent.reception && <Badge variant="neutral">Recepcion</Badge>}
            {agent.channel && (
              <Badge variant="neutral">
                {agent.channel === "META" ? "WhatsApp" : agent.channel === "INSTAGRAM" ? "Instagram" : "Facebook"}
              </Badge>
            )}
          </div>

          {agent.role && (
            <p className="mt-1 text-sm text-muted-foreground">{agent.role}</p>
          )}

          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Icono className="size-3.5" aria-hidden />
            Tono {tono.label.toLowerCase()}
          </p>

          <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
            <MessageSquareMore className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            {resumen ?? "No se pudo cargar el seguimiento"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {canEdit && (
          <>
          <Button
            variant="ghost"
            size="sm"
            loading={pending}
            title={
              agent.reception
                ? "Deja de recibir los mensajes que no encajan en ningun agente"
                : "Recibe los mensajes que no encajan en ningun agente, como un saludo"
            }
            onClick={() =>
              startTransition(async () => {
                await setAgentReceptionAction(businessId, agent.id, !agent.reception);
              })
            }
          >
            <DoorOpen aria-hidden />
            {agent.reception ? "Quitar recepcion" : "Recepcion"}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            loading={pending}
            onClick={() =>
              startTransition(async () => {
                await toggleAgentAction(businessId, agent.id, !agent.enabled);
              })
            }
          >
            <Power aria-hidden />
            {agent.enabled ? "Desactivar" : "Activar"}
          </Button>
          </>
          )}

          {canTools.ver && (
            <Button
              variant="ghost"
              size="sm"
              aria-haspopup="dialog"
              aria-label={`Herramientas de ${agent.name}`}
              onClick={() => setHerramientas(true)}
            >
              <Wrench aria-hidden />
              Herramientas
            </Button>
          )}

          <Button
            variant="ghost"
            size="sm"
            aria-haspopup="dialog"
            aria-label={`Seguimiento personalizado de ${agent.name}`}
            onClick={() => setSeguimiento(true)}
          >
            <MessageSquareMore aria-hidden />
            Seguimiento
          </Button>

          {(canEdit || canDelete) && (
          <Button variant="ghost" size="sm" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
            {abierto ? "Cerrar" : "Configurar"}
            <ChevronDown
              className={`transition-transform ${abierto ? "rotate-180" : ""}`}
              aria-hidden
            />
          </Button>
          )}
        </div>
      </div>

      {abierto && (
        <div className="space-y-6 border-t border-border p-5">
          {canEdit && <AgentForm businessId={businessId} agent={agent} />}

          {canEdit && <AgentPreviewBox businessId={businessId} agentId={agent.id} />}

          {canDelete && (
          <div className="flex justify-end border-t border-border pt-4">
            {confirmando ? (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <span className="text-xs text-muted-foreground">
                  Se borra el agente y su configuracion. El conocimiento no se toca.
                </span>
                <Button variant="ghost" size="sm" onClick={() => setConfirmando(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  loading={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await deleteAgentAction(businessId, agent.id);
                    })
                  }
                >
                  Borrar
                </Button>
              </div>
            ) : (
              <Button variant="ghost" size="sm" onClick={() => setConfirmando(true)}>
                <Trash2 aria-hidden />
                Borrar agente
              </Button>
            )}
          </div>
          )}
        </div>
      )}

      {herramientas && (
        <HerramientasDelAgenteDialog
          agentName={agent.name}
          cargar={cargarHerramientas}
          guardar={(cambio) => cambiarHerramientasDelAgenteAction(businessId, agent.id, cambio)}
          puedeEditar={canTools.editar}
          onClose={() => setHerramientas(false)}
        />
      )}

      {seguimiento && (
        <AgentFollowUpsDialog
          businessId={businessId}
          agent={agent}
          followUps={followUps}
          autoClose={autoClose}
          canEdit={canEditFollowUps}
          canEditDataFields={canDataFields?.editar ?? canEditFollowUps}
          canCreateDataFields={canDataFields?.crear ?? canEditFollowUps}
          canDeleteDataFields={canDataFields?.quitar ?? canEditFollowUps}
          dataFields={dataFields}
          dataCatalog={dataCatalog}
          dataSuggestions={dataSuggestions}
          onClose={() => setSeguimiento(false)}
        />
      )}
    </article>
  );
}
