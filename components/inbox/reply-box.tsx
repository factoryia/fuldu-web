"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { Maximize2, Minimize2, Reply, Send, StickyNote, X } from "lucide-react";

import { replyAction, type ReplyState } from "@/lib/actions/inbox";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import type { KnowledgeDocument, MessageTemplate } from "@/types";
import { CamposCorreo } from "./campos-correo";
import { ComposerActions } from "./composer-actions";
import { TemplatePicker } from "./template-picker";
import { DocumentPicker } from "./document-picker";
import { ProductPicker } from "./product-picker";
import { PlantillasGuardadas } from "./plantillas-guardadas";
import { SugerirRespuesta } from "./sugerir-respuesta";
import {
  useVoiceRecording,
  VoiceMicButton,
  VoiceRecordingBar,
} from "./voice-recorder";
import { Button } from "@/components/ui/button";
import { useEnvioOptimista } from "./envio-optimista";

const initialState: ReplyState = {};

/** Lineas que se ven sin scroll: al escribir, y con la caja ampliada. */
const LINEAS_NORMAL = 3;
const LINEAS_AMPLIADA = 10;

/**
 * La caja crece con lo que se escribe hasta `lineas` y de ahi en adelante
 * hace scroll por dentro.
 *
 * La caja no es controlada, asi que no hay un value que observar: quien
 * cambie el texto a mano -plantillas, IA, el reset al enviar- tiene que
 * llamar a `ajustar`. Al teclear lo hace el onInput.
 */
function useAlturaAutomatica(
  ref: RefObject<HTMLTextAreaElement | null>,
  activo: boolean,
  lineas: number,
) {
  const ajustar = useCallback(() => {
    const caja = ref.current;
    if (!caja) return;
    if (!activo) {
      caja.style.height = "";
      caja.style.overflowY = "";
      return;
    }

    const estilo = getComputedStyle(caja);
    const linea = parseFloat(estilo.lineHeight) || parseFloat(estilo.fontSize) * 1.2;
    const relleno = parseFloat(estilo.paddingTop) + parseFloat(estilo.paddingBottom);
    const tope = linea * lineas + relleno;

    // Se mide con la caja en auto y se vuelve a la altura de antes sin
    // transicion, para que lo que se anime sea el paso de la vieja a la nueva.
    const antes = caja.style.height;
    const scroll = caja.scrollTop;
    caja.style.transition = "none";
    caja.style.height = "auto";
    const contenido = caja.scrollHeight;
    caja.style.height = antes;
    void caja.offsetHeight;
    caja.style.transition = "";

    caja.style.height = `${Math.min(contenido, tope)}px`;
    caja.style.overflowY = contenido > tope + 1 ? "auto" : "hidden";
    caja.scrollTop = scroll;
  }, [ref, activo, lineas]);

  useLayoutEffect(() => {
    ajustar();
  }, [ajustar]);

  // Cambiar el ancho -girar el movil, abrir un panel- cambia donde parte
  // cada linea. La altura que pone `ajustar` tambien dispara el observer,
  // por eso solo se reacciona al ancho.
  useEffect(() => {
    const caja = ref.current;
    if (!caja || !activo) return;
    let ancho = caja.clientWidth;
    const observer = new ResizeObserver(() => {
      if (caja.clientWidth === ancho) return;
      ancho = caja.clientWidth;
      ajustar();
    });
    observer.observe(caja);
    return () => observer.disconnect();
  }, [ref, activo, ajustar]);

  return ajustar;
}

/**
 * La caja de respuesta de un hilo.
 *
 * Todo lo que sale de aqui sale por el canal del hilo: no hay ningun
 * control que elija canal. En correo, el remitente es el buzon del hilo y se
 * muestra fijo; en chat, cuando el negocio tiene varios numeros, se dice por
 * cual va a salir para que quien contesta no tenga que deducirlo de la lista
 * que estaba mirando.
 */
export function ReplyBox({
  conversationId,
  businessId,
  templates,
  documents,
  correo,
  canal,
  ventanaCerrada = false,
  sugerir = true,
}: {
  conversationId: string;
  /** Null en una sesion sin negocio: entonces no hay plantillas que ofrecer. */
  businessId?: string | null;
  templates: MessageTemplate[];
  documents: KnowledgeDocument[];
  correo?: {
    para: string;
    asunto: string | null;
    /** El buzon del hilo, o null si el hilo no tiene canal. */
    remitente: { id: string; email: string } | null;
  };
  /**
   * Por donde sale la respuesta de un chat, como se lee: "WhatsApp · 311 846
   * 3958". Solo se muestra cuando el negocio tiene mas de un numero, que es
   * cuando hace falta decirlo.
   */
  canal?: { etiqueta: string; varios: boolean };
  /**
   * La ventana gratis de WhatsApp ya cerro: solo plantilla (o nota interna).
   * El texto libre se bloquea para no mandar algo que Meta va a rechazar.
   */
  ventanaCerrada?: boolean;
  /** El icono de la IA. Se quita cuando encima ya esta "Proponer respuesta". */
  sugerir?: boolean;
}) {
  const action = replyAction.bind(null, conversationId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Lo ultimo que se solto, por si el envio falla y hay que devolverlo.
  const enElAire = useRef("");
  const envio = useEnvioOptimista();

  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState(false);
  const [escribiendo, setEscribiendo] = useState(false);
  const onAudioListo = useCallback((f: File) => {
    setFile(f);
  }, []);

  const voz = useVoiceRecording(onAudioListo);

  // El correo tiene su propia caja grande; la que crece es la del chat y la
  // de la nota.
  const compacta = !(correo && !note);
  const [ampliada, setAmpliada] = useState(false);
  const ajustarAltura = useAlturaAutomatica(
    textareaRef,
    compacta && !voz.grabando,
    ampliada ? LINEAS_AMPLIADA : LINEAS_NORMAL,
  );

  /**
   * Manda, sin hacer esperar a nadie.
   *
   * Entre pulsar enviar y que la pantalla se entere pasan varios segundos:
   * el proveedor -WhatsApp, Instagram, el correo-, la base, y volver a pintar
   * la bandeja entera. Antes la caja se quedaba bloqueada todo ese rato y el
   * mensaje no aparecia por ningun lado, asi que no habia forma de saber si
   * habia salido. Ahora se pinta en el hilo marcado como en camino y la caja
   * queda libre para el siguiente.
   *
   * El correo se queda como estaba: ahi lo que se pierde si falla no es una
   * linea, es un correo entero con su destinatario y su asunto.
   */
  function enviar(datos: FormData) {
    if (correo) {
      formAction(datos);
      return;
    }

    const texto = String(datos.get("content") ?? "").trim();
    const adjunto = datos.get("media");
    const conArchivo = adjunto instanceof File && adjunto.size > 0;

    // Sin nada que mandar no se pinta nada: contesta la accion, que es quien
    // sabe decirlo con sus palabras.
    if (texto || conArchivo) {
      envio?.encolar({
        texto,
        nota: datos.get("mode") === "note",
        archivo: conArchivo ? (adjunto as File).name : null,
      });
      enElAire.current = texto;
      formRef.current?.reset();
      ajustarAltura();
      setFile(null);
      setEscribiendo(false);
    }

    formAction(datos);
  }

  /**
   * Escribe en la caja lo que llega de una plantilla o de la IA.
   *
   * La caja no es controlada -el formulario lee su value al enviar-, asi que
   * se escribe en el nodo. Lo que ya hubiera escrito no se pisa: se anade
   * debajo, porque perder lo tecleado por pulsar un boton es lo que hace que
   * nadie vuelva a pulsarlo.
   */
  const escribirEnLaCaja = useCallback((texto: string) => {
    const caja = textareaRef.current;
    if (!caja) return;
    const previo = caja.value.trim();
    caja.value = previo === "" ? texto : previo + "\n" + texto;
    setEscribiendo(caja.value.trim() !== "");
    ajustarAltura();
    caja.focus();
    caja.setSelectionRange(caja.value.length, caja.value.length);
  }, [ajustarAltura]);

  const [ultimoEnvio, setUltimoEnvio] = useState(state.sentAt);
  if (state.sentAt !== ultimoEnvio) {
    setUltimoEnvio(state.sentAt);
    setFile(null);
    setEscribiendo(false);
    setNote(false);
  }

  useEffect(() => {
    if (!state.sentAt) return;
    formRef.current?.reset();
    ajustarAltura();
  }, [state.sentAt, ajustarAltura]);

  /*
    No salio: se le devuelve lo que escribio. La burbuja en camino ya se ha
    ido sola -React descarta lo optimista al terminar el envio-, asi que sin
    esto el texto desapareceria de la pantalla y de la caja a la vez, y habria
    que volver a escribirlo de memoria.
  */
  useEffect(() => {
    if (!state.falloEn) return;
    const caja = textareaRef.current;
    const perdido = enElAire.current;
    if (!caja || !perdido || caja.value.trim()) return;
    caja.value = perdido;
    setEscribiendo(true);
    ajustarAltura();
    caja.focus();
  }, [state.falloEn, ajustarAltura]);

  useEffect(() => {
    if (escribiendo || note) textareaRef.current?.focus();
  }, [escribiendo, note]);

  function cerrar() {
    setEscribiendo(false);
    setNote(false);
    setFile(null);
  }

  if (correo && !escribiendo && !note) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        {state.error && (
          <Alert variant="error" className="w-full">
            {state.error}
          </Alert>
        )}
        <Button type="button" variant="outline" size="sm" onClick={() => setEscribiendo(true)}>
          <Reply aria-hidden />
          Responder
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setNote(true)}>
          <StickyNote aria-hidden />
          Nota
        </Button>
      </div>
    );
  }

  // Ventana de WhatsApp cerrada: texto libre no sirve. Solo plantilla o nota.
  if (ventanaCerrada && !note && !correo) {
    return (
      <div className="space-y-2">
        {state.error && <Alert variant="error">{state.error}</Alert>}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2.5">
          <TemplatePicker
            conversationId={conversationId}
            businessId={businessId}
            templates={templates}
          />
          <Button type="button" variant="ghost" size="sm" onClick={() => setNote(true)}>
            <StickyNote aria-hidden />
            Nota interna
          </Button>
          {canal?.varios && (
            <span className="ml-auto text-[12px] text-subtle">Sale por {canal.etiqueta}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} action={enviar} className="space-y-2">
      <input type="hidden" name="mode" value={note ? "note" : "reply"} />
      {state.error && <Alert variant="error">{state.error}</Alert>}

      <div className={cn(
          "rounded-3xl border px-3.5 pb-2 pt-1 shadow-[0_5px_14px_rgba(0,0,0,0.05)] transition-colors",
          note
            ? "border-badge-brand-foreground/30 bg-badge-brand/60"
            : "border-foreground/10 bg-card focus-within:border-[#3988e5]/60",
        )}>
        {correo && !note && (
          <CamposCorreo
            para={correo.para}
            asunto={correo.asunto}
            remitente={correo.remitente}
            onCerrar={cerrar}
          />
        )}
        {correo && note && (
          <div className="flex justify-end px-1 pt-1">
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar"
              className="flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        )}

        {voz.grabando ? (
          <VoiceRecordingBar
            segundos={voz.segundos}
            onCancel={voz.cancelar}
            onFinish={voz.terminar}
          />
        ) : (
          <>
        <label htmlFor="content" className="sr-only">
          Escribe tu respuesta
        </label>
        <div className="flex items-start gap-1">
        <textarea
          ref={textareaRef}
          id="content"
          name="content"
          rows={correo && !note ? 5 : 1}
          placeholder={
            note
              ? "Nota para el equipo, el cliente no la vera..."
              : correo
                ? "Escribe la respuesta..."
                : "Escribe un mensaje..."
          }
          disabled={!!correo && pending}
          className={cn(
            "w-full min-w-0 flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-relaxed outline-none placeholder:text-subtle disabled:opacity-50",
            compacta
              ? "min-h-[42px] transition-[height] duration-150 ease-out motion-reduce:transition-none"
              : "min-h-32 max-h-64",
          )}
          onInput={compacta ? ajustarAltura : undefined}
          onKeyDown={(e) => {
            if (correo && !note) return;
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (e.currentTarget.value.trim() || file) formRef.current?.requestSubmit();
            }
          }}
        />
        {/* En la esquina y no en la fila de acciones: en un movil esa fila ya
            va justa y un boton mas la saca de la pantalla. */}
        {compacta && (
          <button
            type="button"
            title={ampliada ? "Reducir la caja" : "Ampliar la caja"}
            aria-label={ampliada ? "Reducir la caja" : "Ampliar la caja"}
            aria-pressed={ampliada}
            onClick={() => {
              setAmpliada((v) => !v);
              textareaRef.current?.focus();
            }}
            className={cn(
              "mt-2 flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              ampliada && "bg-accent text-foreground",
            )}
          >
            {ampliada ? (
              <Minimize2 className="size-3.5" strokeWidth={1.8} aria-hidden />
            ) : (
              <Maximize2 className="size-3.5" strokeWidth={1.8} aria-hidden />
            )}
          </button>
        )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <ComposerActions
              file={file}
              onPick={setFile}
              disabled={!!correo && pending}
              sinAdjuntos={!!correo}
              note={note}
              onToggleNote={(v) => {
                setNote(v);
                if (v) setFile(null);
              }}
              templates={
                correo ? undefined : (
                <TemplatePicker
                  conversationId={conversationId}
                  businessId={businessId}
                  templates={templates}
                  disabled={note || (!!correo && pending)}
                />
                )
              }
              voice={
                correo ? undefined : (
                <VoiceMicButton
                  onClick={voz.empezar}
                  disabled={note || (!!correo && pending)}
                  soportado={voz.soportado}
                />
                )
              }
              extra={
                <>
                  {businessId && (
                    <PlantillasGuardadas
                      businessId={businessId}
                      disabled={!!correo && pending}
                      onElegir={escribirEnLaCaja}
                      textoActual={() => textareaRef.current?.value ?? ""}
                    />
                  )}
                  {/* La nota interna es para el equipo: proponerle a la IA que
                      la escriba no tiene sentido. */}
                  {!note && sugerir && (
                    <SugerirRespuesta
                      conversationId={conversationId}
                      disabled={!!correo && pending}
                      hayTexto={() => (textareaRef.current?.value ?? "").trim() !== ""}
                      onSugerencia={escribirEnLaCaja}
                    />
                  )}
                </>
              }
              documents={
                correo ? undefined : (
                <>
                  <DocumentPicker
                    conversationId={conversationId}
                    documents={documents}
                    disabled={note || (!!correo && pending)}
                  />
                  {/* El catalogo del negocio: mandar productos a mano, con su
                      foto y su ficha, como los manda el agente. */}
                  <ProductPicker conversationId={conversationId} disabled={note} />
                </>
                )
              }
            />

          <div className="flex items-center gap-3">
            <span className="hidden text-[12px] text-subtle 2xl:inline" data-testid="ayuda-envio">
              {note
                ? "Solo la vera tu equipo"
                : correo
                  ? "Enviar manda un correo"
                  : canal?.varios
                    ? `Sale por ${canal.etiqueta}`
                    : "Enter envia · Shift + Enter salta de linea"}
            </span>
            {correo && !note ? (
              <Button type="submit" loading={pending} size="sm">
                Enviar correo
              </Button>
            ) : (
              <Button
                type="submit"
                aria-label={note ? "Guardar la nota" : "Enviar"}
                className="size-8 shrink-0 rounded-full bg-[#3988e5] p-0 text-white hover:bg-[#3988e5]/90"
              >
                <Send className="size-4" aria-hidden />
              </Button>
            )}
          </div>
        </div>
          </>
        )}
      </div>
    </form>
  );
}
