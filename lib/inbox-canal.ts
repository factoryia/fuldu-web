import { conversationCanal, INBOX_CANALES } from "@/lib/cuentas";
import type { Conversation, InboxChannel } from "@/types";

/**
 * El canal de un hilo, visto desde la pantalla.
 *
 * Todo lo de aqui sale de lo que el servidor dice del HILO -su `channelId`,
 * su etiqueta, su tipo-, nunca de que numero se este mirando en la lista ni
 * de cual sea el primero de los buzones conectados. El hilo entro por un
 * canal y va a salir por ese canal; la pantalla lo cuenta, no lo elige.
 */

/**
 * Un numero, escrito como se lee.
 *
 * Llega en E.164 -+573118463958- y asi es una tira de doce digitos que hay
 * que deletrear para saber si es el viejo o el nuevo. Agrupado en tres
 * bloques se reconoce de un vistazo, que es todo lo que se le pide a esta
 * etiqueta. Si no encaja con un movil colombiano se deja tal cual: mejor un
 * numero feo que uno partido por donde no es.
 */
export function comoSeLee(etiqueta: string) {
  const m = /^\+57(\d{3})(\d{3})(\d{4})$/.exec(etiqueta.replace(/\s/g, ""));
  return m ? `${m[1]} ${m[2]} ${m[3]}` : etiqueta;
}

type HiloConCanal = Pick<Conversation, "channelId" | "channelLabel" | "channel" | "contactRef">;

/**
 * El buzon por el que sale una respuesta a este hilo: el del hilo, y ningun
 * otro.
 *
 * Antes se ofrecian TODOS los buzones del negocio y salia elegido el
 * primero. Con dos buzones, contestar un hilo del segundo mandaba el
 * `fromChannelId` del primero, y el servidor -con razon- lo rechazaba. Aqui
 * no hay eleccion: el hilo dice su canal, y si ese canal es un buzon
 * conectado se usa su direccion; si ya no esta conectado, la etiqueta que
 * el servidor guardo del hilo, para que la pantalla siga diciendo la
 * verdad aunque el envio vaya a fallar.
 *
 * @return null si el hilo no tiene canal: entonces no hay remitente que
 *         mostrar, y el servidor tampoco va a dejar salir nada.
 */
export function remitenteDelHilo(
  conversation: Pick<Conversation, "channelId" | "channelLabel">,
  canales: Pick<InboxChannel, "id" | "accountRef">[],
): { id: string; email: string } | null {
  if (!conversation.channelId) return null;
  const propio = canales.find((c) => c.id === conversation.channelId);
  const email = propio?.accountRef ?? conversation.channelLabel ?? null;
  return email ? { id: conversation.channelId, email } : null;
}

/**
 * Como se nombra el canal del hilo en pantalla: "WhatsApp · 311 846 3958".
 *
 * Sin etiqueta -hilos anteriores al multicanal- queda solo el tipo.
 */
export function describirCanal(conversation: HiloConCanal): string {
  const tipo = conversationCanal(conversation);
  const nombre = INBOX_CANALES.find((c) => c.value === tipo)?.label ?? "WhatsApp";
  return conversation.channelLabel ? `${nombre} · ${comoSeLee(conversation.channelLabel)}` : nombre;
}
