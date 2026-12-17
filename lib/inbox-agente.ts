import { agenteAtiende, type AgentChannel, type AiAgent, type Conversation, type InboxChannel, type InboxProvider, type MessageChannel } from "@/types";

/**
 * Si un agente lleva cada chat de la bandeja.
 *
 * Antes era un solo dato para todo el negocio: "hay algun agente encendido y
 * con respuesta automatica". Valia cuando los agentes eran de todo el negocio.
 * Desde que un agente es de un canal y cada canal tiene su interruptor
 * "Agente / Persona", quien contesta depende del canal del chat, y ese dato
 * unico mentia: en MvL los cinco agentes de todos los canales siguen
 * encendidos, asi que poner Instagram en "Persona" dejaba "Agente" en todos
 * los chats de Instagram.
 *
 * Se decide aqui con lo que el layout ya trae -los agentes y los canales del
 * negocio-, sin pedir nada mas al servidor.
 */

/**
 * Lo que hace falta para decidirlo. Serializable: cruza del layout, que es de
 * servidor, a la lista, que es de cliente.
 */
export interface AgentesDeLaBandeja {
  /** Los agentes que contestan solos -encendidos y con respuesta automatica- y su canal. */
  agentes: { channel: AgentChannel | null }[];
  /** Los canales conectados y su interruptor "Agente / Persona". */
  canales: { id: string; provider: InboxProvider; agentEnabled: boolean }[];
}

export const SIN_AGENTES: AgentesDeLaBandeja = { agentes: [], canales: [] };

export function agentesDeLaBandeja(
  agents: Pick<AiAgent, "enabled" | "autoReply" | "channel">[],
  channels: Pick<InboxChannel, "id" | "provider" | "agentEnabled">[],
): AgentesDeLaBandeja {
  return {
    agentes: agents.filter((a) => a.enabled && a.autoReply).map((a) => ({ channel: a.channel })),
    // Sin el campo, encendido: es como nace un canal en el servidor.
    canales: channels.map((c) => ({ id: c.id, provider: c.provider, agentEnabled: c.agentEnabled !== false })),
  };
}

/** El tipo de canal de un hilo como lo nombra el agente. Telegram no tiene agentes. */
const PROVEEDOR: Partial<Record<MessageChannel, InboxProvider>> = {
  whatsapp: "META",
  instagram: "INSTAGRAM",
  facebook: "FACEBOOK",
  messenger: "FACEBOOK",
  gmail: "EMAIL",
};

/**
 * Si un agente del negocio contesta solo en este chat.
 *
 * Repite las dos rejas por canal del servidor, en el mismo orden:
 *
 *  1. El interruptor del canal (`IncomingMessageService`): en "Persona" no
 *     contesta ningun agente, haya los que haya.
 *  2. El enrutado por canal (`AgentReplyService`): contestan los agentes de
 *     ese canal y, si no tiene ninguno, los de todos los canales. Basta con
 *     que alguno atienda el canal: un agente de todos los atiende todos.
 *
 * Lo que es del chat -resuelto, asignado a alguien- lo mira quien pinta.
 *
 * El canal se busca por el `channelId` del hilo. Si ya no esta conectado, se
 * mira solo el tipo -sin interruptor que consultar-, y un hilo sin tipo
 * conocido, anterior al multicanal, sigue como antes: basta un agente
 * cualquiera.
 */
export function agenteContestaEnElChat(
  conversation: Pick<Conversation, "channelId" | "channel">,
  bandeja: AgentesDeLaBandeja,
): boolean {
  const canal = conversation.channelId
    ? bandeja.canales.find((c) => c.id === conversation.channelId)
    : undefined;
  if (canal && !canal.agentEnabled) return false;

  const proveedor = canal?.provider ?? (conversation.channel ? PROVEEDOR[conversation.channel] : undefined);
  if (!proveedor) return bandeja.agentes.length > 0;

  return bandeja.agentes.some((a) => agenteAtiende(a.channel, proveedor));
}
