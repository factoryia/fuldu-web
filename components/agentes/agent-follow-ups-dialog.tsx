"use client";

import { useCallback, useState } from "react";

import { Dialog } from "@/components/ui/dialog";
import { Tabs } from "@/components/ui/tabs";
import { AgentDataFieldsForm } from "./agent-data-fields";
import { AgentFollowUpsForm } from "./agent-follow-ups";
import type {
  AgentDataField,
  AgentFollowUpMode,
  AgentFollowUps,
  AiAgent,
  AutoCloseSettings,
  DataFieldCatalogEntry,
  DataFieldSuggestion,
} from "@/types";
import { confirmar } from "@/lib/confirmar";

type Pestana = "mensajes" | "datos";

/**
 * El seguimiento personalizado de un agente, fuera de su tarjeta.
 *
 * Son dos formularios que ya existian -los mensajes del cierre y los datos que
 * recopila- y que juntos son lo mas largo del agente. Aqui solo se ordenan en
 * dos pestanas; cada uno guarda como siempre (los mensajes con su boton, los
 * datos al cambiar cada uno).
 *
 * Las dos pestanas quedan montadas y solo se esconde la que no se ve: cambiar
 * de pestana no borra lo escrito en la otra. Cerrar con algo sin guardar
 * pregunta antes, porque el modal se cierra tambien con Escape o pulsando
 * fuera, que es facil hacer sin querer.
 */
export function AgentFollowUpsDialog({
  businessId,
  agent,
  followUps,
  autoClose,
  canEdit,
  canEditDataFields = canEdit,
  canCreateDataFields = canEditDataFields,
  canDeleteDataFields = canEditDataFields,
  dataFields,
  dataCatalog,
  dataSuggestions,
  onClose,
}: {
  businessId: string;
  agent: AiAgent;
  followUps: AgentFollowUps | null;
  autoClose: AutoCloseSettings | null;
  /** PUT_SEGUIMIENTOS_AGENTE: los mensajes de seguimiento (pestana Mensajes). */
  canEdit: boolean;
  /**
   * Los datos a recopilar van aparte (permisos v2): PUT_, POST_ y
   * DELETE_CAMPOS_AGENTE. Sin pasarlos, lo mismo que canEdit.
   */
  canEditDataFields?: boolean;
  canCreateDataFields?: boolean;
  canDeleteDataFields?: boolean;
  dataFields: AgentDataField[] | null;
  dataCatalog: DataFieldCatalogEntry[];
  dataSuggestions: DataFieldSuggestion[];
  onClose: () => void;
}) {
  const [pestana, setPestana] = useState<Pestana>("mensajes");
  const [mensajesSinGuardar, setMensajesSinGuardar] = useState(false);
  const [datosSinGuardar, setDatosSinGuardar] = useState(false);
  const alMensajes = useCallback((hay: boolean) => setMensajesSinGuardar(hay), []);
  const alDatos = useCallback((hay: boolean) => setDatosSinGuardar(hay), []);

  async function cerrar() {
    if (
      (mensajesSinGuardar || datosSinGuardar) &&
      !(await confirmar({
        titulo: "¿Descartar los cambios?",
        detalle: `Hay cambios sin guardar en el seguimiento de ${agent.name}.`,
        accion: "Descartar",
        cancelar: "Seguir editando",
        peligro: true,
      }))
    ) {
      return;
    }
    onClose();
  }

  const datos = dataFields?.length ?? 0;
  const pestanas: { id: Pestana; label: string }[] = [
    { id: "mensajes", label: `Mensajes${mensajesSinGuardar ? " *" : ""}` },
    { id: "datos", label: `Datos a recopilar${datos > 0 ? ` (${datos})` : ""}${datosSinGuardar ? " *" : ""}` },
  ];

  return (
    <Dialog
      title={`Seguimiento personalizado: ${agent.name}`}
      description="Cada pestana guarda por su cuenta: los mensajes con su boton y los datos al cambiar cada uno."
      onClose={cerrar}
      size="xl"
    >
      {/*
        Pegadas arriba, con el nombre del agente: el contenido es largo y al
        bajar el titulo se va, pero no se pierde de quien es ni en que parte se esta.
      */}
      <div className="sticky top-0 z-10 -mx-6 flex items-end gap-3 bg-card px-6 pt-2">
        <Tabs
          tabs={pestanas}
          active={pestana}
          onChange={(id) => setPestana(id as Pestana)}
          className="min-w-0 flex-1"
        />
        <span className="hidden max-w-[40%] truncate border-b sm:block border-border pb-2.5 text-xs text-muted-foreground">
          {agent.name}
        </span>
      </div>

      <div role="tabpanel" aria-label="Mensajes" hidden={pestana !== "mensajes"} className="pt-5">
        <AgentFollowUpsForm
          businessId={businessId}
          agentId={agent.id}
          followUps={followUps}
          general={autoClose}
          vigente={agent.enabled && agent.autoReply}
          canEdit={canEdit}
          datosObligatorios={
            dataFields ? dataFields.filter((f) => f.enabled && f.required).length : undefined
          }
          onCambiosSinGuardar={alMensajes}
        />
      </div>

      <div role="tabpanel" aria-label="Datos a recopilar" hidden={pestana !== "datos"} className="pt-5">
        <AgentDataFieldsForm
          businessId={businessId}
          agentId={agent.id}
          fields={dataFields}
          catalog={dataCatalog}
          suggestions={dataSuggestions}
          canEdit={canEditDataFields}
          canCreate={canCreateDataFields}
          canDelete={canDeleteDataFields}
          maxBytes={followUps?.maxBytes ?? null}
          nameBytes={followUps?.nameBytes ?? 40}
          onCambiosSinGuardar={alDatos}
        />
      </div>
    </Dialog>
  );
}

const MODO: Record<AgentFollowUpMode, string> = {
  INHERIT: "como el negocio",
  ON: "activado",
  OFF: "desactivado",
};
const MODO_FEMENINO: Record<AgentFollowUpMode, string> = {
  INHERIT: "como el negocio",
  ON: "activada",
  OFF: "desactivada",
};

/**
 * Como esta el seguimiento guardado del agente, en una linea para su tarjeta.
 * Null si no se pudo cargar: la tarjeta no inventa un estado.
 */
export function resumenDelSeguimiento(
  followUps: AgentFollowUps | null,
  dataFields: AgentDataField[] | null,
): string | null {
  if (!followUps) return null;
  const partes = [`Seguimiento ${MODO[followUps.followUp]}`, `despedida ${MODO_FEMENINO[followUps.farewell]}`];
  if (dataFields) {
    const activos = dataFields.filter((f) => f.enabled);
    const obligatorios = activos.filter((f) => f.required).length;
    if (activos.length === 0) partes.push("sin datos que recopilar");
    else {
      partes.push(
        `${activos.length} ${activos.length === 1 ? "dato" : "datos"} que recopilar` +
          (obligatorios > 0
            ? ` (${obligatorios} ${obligatorios === 1 ? "obligatorio" : "obligatorios"})`
            : ""),
      );
    }
  }
  return partes.join(" · ");
}
