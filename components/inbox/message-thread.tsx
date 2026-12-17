import { Bot, Clock, Smartphone } from "lucide-react";

import { cn } from "@/lib/utils";
import { clockTime } from "@/lib/format";
import { DeliveryTicks } from "./delivery-ticks";
import { esSticker, MessageAttachment, tituloTranscripcion } from "./message-attachment";
import type { Message } from "@/types";

/** Un dia por pastilla: "Hoy", "Ayer" o la fecha corta. */
function dayLabel(iso: string) {
  const fecha = new Date(iso);
  const hoy = new Date();
  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);

  const mismoDia = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (mismoDia(fecha, hoy)) return "Hoy";
  if (mismoDia(fecha, ayer)) return "Ayer";
  return fecha.toLocaleDateString("es-CO", { day: "numeric", month: "long" });
}

/**
 * El hilo de una conversacion.
 *
 * Se agrupan los mensajes seguidos del mismo autor y el grupo se marca una sola
 * vez: hora abajo. Sin avatar ni icono al lado: el primero de una tanda los
 * tenia y el siguiente no, y las burbujas arrancaban cada una de un sitio.
 * Quien habla lo dice el lado; la IA, el "Automatica" de la hora; la nota, el
 * borde discontinuo.
 *
 * La burbuja entrante tiene fondo propio y no borde: sobre un panel blanco, un
 * contorno de 1 px se lee como una caja de formulario, no como algo que alguien
 * dijo. La esquina del lado de quien habla va menos redondeada, que es lo que
 * apunta a quien habla sin necesidad de dibujar un pico.
 *
 * Se distingue lo que contesto la IA de lo que escribio una persona: es lo
 * primero que necesita saber un asesor al abrir un hilo que no empezo el.
 */
export function MessageThread({
  messages,
  businessId,
  canal,
}: {
  messages: Message[];
  /** Null si quien mira no pertenece a ningun negocio: entonces no se marca nada. */
  businessId?: string | null;
  /** Por donde va el hilo, para nombrar la app del negocio por su nombre. */
  canal?: string | null;
}) {
  return (
    // Sin tope de ancho a proposito. El limite vive en la burbuja (480 px, que
    // es donde una linea de 15 px se lee comoda); centrar ademas el contenedor
    // dejaba los mensajes flotando en mitad del panel, y entonces "izquierda" y
    // "derecha" dejan de significar quien habla.
    <div className="flex flex-col py-2">
      {messages.map((m, i) => {
        const anterior = messages[i - 1];
        const siguiente = messages[i + 1];
        const saliente = m.direction === "OUTBOUND";
        const esIa = m.authorType === "AI";
        const desdeLaApp = m.authorType === "BUSINESS_APP";
        const esNota = m.internal;
        const sticker = esSticker(m.attachment);
        const foto = m.attachment?.type === "IMAGE" && !sticker;

        const nuevoDia = !anterior || dayLabel(anterior.createdAt) !== dayLabel(m.createdAt);
        const mismaTanda = (otro?: Message) =>
          otro != null &&
          otro.direction === m.direction &&
          otro.authorType === m.authorType &&
          otro.internal === m.internal;

        // Un asunto nuevo abre grupo aunque el remitente sea el mismo: en
        // correo, cambiar de asunto es cambiar de tema, y agrupar dos temas
        // distintos en la misma tanda los hace parecer un solo hilo.
        const cambiaAsunto = m.subject != null && anterior?.subject !== m.subject;
        const abreGrupo = nuevoDia || !mismaTanda(anterior) || cambiaAsunto;
        const cierraGrupo =
          !mismaTanda(siguiente) ||
          (siguiente != null && dayLabel(siguiente.createdAt) !== dayLabel(m.createdAt));

        return (
          <div key={m.id}>
            {nuevoDia && (
              <div className="flex justify-center py-6">
                <span className="rounded-full bg-muted px-3.5 py-1.5 text-[12px] font-medium text-muted-foreground">
                  {dayLabel(m.createdAt)}
                </span>
              </div>
            )}

            <div
              className={cn(
                "flex",
                saliente ? "justify-end" : "justify-start",
                // mt-8 entre hablantes distintos: con audio + transcripcion,
                // mt-5 dejaba las burbujas pegadas (sobre todo al cambiar de
                // lado). mt-1.5 dentro de la misma tanda: 3px era invisible.
                abreGrupo ? "mt-8 first:mt-0" : "mt-1.5",
              )}
            >
              <div className={cn("flex min-w-0 flex-col", saliente ? "items-end" : "items-start")}>
                <div
                  className={cn(
                    // El tope es el menor de los dos: 480 px donde quepan, y el
                    // ancho disponible donde no. Con un tope fijo la burbuja se
                    // dimensiona a su contenido y `items-start/end` no la deja
                    // encoger, asi que una URL larga -que no tiene por donde
                    // partirse- la estiraba fuera de la pantalla en el movil y
                    // `break-words` no llegaba a actuar nunca.
                    "max-w-[min(480px,100%)] text-[15px] leading-[1.55] rounded-2xl",
                    // Aun no ha salido: se ve, pero mas apagado que lo que ya
                    // esta entregado.
                    m.pendiente && "opacity-60",
                    // Una imagen llena la burbuja hasta el borde; el texto no.
                    // El sticker no lleva burbuja: si se pinta como foto, sale
                    // enorme y deja de leerse como sticker.
                    sticker ? "bg-transparent p-0" : foto ? "p-1.5" : "px-4 py-2.5",
                    // La nota se distingue con borde discontinuo, no solo con
                    // color: es la diferencia entre "lo vio el cliente" y "no
                    // lo vio", y no puede depender de acordarse de un matiz.
                    esNota
                      ? "border border-dashed border-badge-brand-foreground/40 bg-badge-brand text-badge-brand-foreground"
                      : sticker
                        ? ""
                        : saliente
                          ? "bg-chat-out text-chat-out-foreground"
                          : "bg-chat-in text-chat-in-foreground",
                    // La esquina del lado de quien habla se cierra solo en el
                    // primer mensaje: es quien habla.
                    !sticker && abreGrupo && (saliente ? "rounded-tr-md" : "rounded-tl-md"),
                  )}
                >
                  {/* El asunto solo se pinta cuando abre grupo: repetirlo en
                      cada mensaje de la misma cadena de correos es ruido. */}
                  {m.subject && abreGrupo && (
                    <p
                      className={cn(
                        "mb-1 border-b pb-1.5 text-[13px] font-medium",
                        saliente ? "border-white/20" : "border-border",
                      )}
                    >
                      {m.subject}
                    </p>
                  )}

                  {m.attachment && (
                    <MessageAttachment attachment={m.attachment} outgoing={saliente} />
                  )}

                  {m.transcript && !sticker && (
                    <div
                      className={cn(
                        "mt-1.5 border-t pt-1.5",
                        saliente ? "border-white/20" : "border-border",
                      )}
                    >
                      <p className="text-[11px] uppercase tracking-[0.06em] opacity-60">
                        {tituloTranscripcion(m.attachment?.type)}
                      </p>
                      <p className="mt-0.5 whitespace-pre-wrap break-words text-[13px] opacity-90">
                        {m.transcript}
                      </p>
                    </div>
                  )}

                  {/* El pie de foto es opcional: un mensaje puede ser solo el
                      archivo, y ahi no debe quedar un parrafo vacio. */}
                  {m.content && (
                    <p
                      className={cn(
                        "whitespace-pre-wrap break-words",
                        m.attachment && (foto ? "px-2.5 pb-1 pt-2" : "pt-2"),
                      )}
                    >
                      {m.content}
                    </p>
                  )}

                  {/*
                    Hora y palomitas DENTRO de la burbuja, abajo a la derecha:
                    igual que WhatsApp. Fuera, en gris subtil, casi no se
                    leian sobre el fondo oscuro. mt-2.5 y gap-1.5: sin eso
                    el pie quedaba pegado al ultimo renglon del texto.
                  */}
                  {cierraGrupo && !sticker && (
                    <span
                      className={cn(
                        "mt-2.5 flex items-center justify-end gap-1.5 pt-0.5 text-[11px] leading-none",
                        foto && "px-2.5 pb-0.5",
                        saliente
                          ? "text-chat-out-foreground/70"
                          : esNota
                            ? "text-badge-brand-foreground/70"
                            : "text-chat-in-foreground/55",
                      )}
                    >
                      {m.pendiente ? (
                        <>
                          <Clock className="size-3 shrink-0 opacity-80" aria-hidden />
                          <span>Enviando...</span>
                        </>
                      ) : (
                        <>
                          <time dateTime={m.createdAt}>{clockTime(m.createdAt)}</time>
                          {saliente && !esNota && (
                            <DeliveryTicks status={m.status ?? "SENT"} />
                          )}
                        </>
                      )}
                    </span>
                  )}
                </div>

                {/* Sticker: sin burbuja, la hora va debajo. */}
                {cierraGrupo && sticker && (
                  <span className="mt-1 flex items-center gap-1 px-1 text-[11px] text-subtle">
                    {m.pendiente ? (
                      <>
                        <Clock className="size-3" aria-hidden />
                        Enviando...
                      </>
                    ) : (
                      <>
                        <time dateTime={m.createdAt}>{clockTime(m.createdAt)}</time>
                        {saliente && <DeliveryTicks status={m.status ?? "SENT"} />}
                      </>
                    )}
                  </span>
                )}

                {/* Quien lo escribio: fuera de la burbuja, solo cuando NO fue
                    una persona desde aqui (agente o app del celular).
                    mb-2: el icono no puede quedar metido en la burbuja de abajo. */}
                {cierraGrupo && !m.pendiente && !esNota && saliente && (esIa || desdeLaApp) && (
                  <span
                    className="mb-2 mt-1.5 flex items-center gap-1 px-1 text-[12px] text-subtle"
                    title={esIa ? "Lo contesto el agente" : nombreDeLaApp(canal)}
                  >
                    {esIa ? (
                      <Bot className="size-3.5" aria-label="Contesto el agente" />
                    ) : (
                      <Smartphone className="size-3.5" aria-label={nombreDeLaApp(canal)} />
                    )}
                  </span>
                )}
                {cierraGrupo && esNota && (
                  <span className="mb-2 mt-1.5 px-1 text-[12px] text-subtle">
                    Nota privada, el cliente no la ve
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Como se llama la aplicacion por la que contesto el negocio.
 *
 * Por su nombre y no "la app del negocio": quien atiende necesita saber donde
 * ir a mirar la conversacion completa, y en Instagram y WhatsApp eso son dos
 * aplicaciones distintas.
 */
function nombreDeLaApp(canal?: string | null): string {
  switch (canal) {
    case "INSTAGRAM":
      return "Desde Instagram";
    case "FACEBOOK":
      return "Desde Messenger";
    case "WHATSAPP":
    case "META":
    case "YCLOUD":
      return "Desde WhatsApp Business";
    default:
      return "Desde la app del negocio";
  }
}
