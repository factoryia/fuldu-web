"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Check,
  Cpu,
  MoreVertical,
  History,
  Mail,
  Search,
  SquarePen,
} from "lucide-react";

import { AsistenteComposer } from "@/components/asistente/asistente-composer";
import { IconoChatDialog } from "@/components/asistente/asistente-icono";
import { AsistenteImagenes } from "@/components/asistente/asistente-imagenes";
import { AsistenteMensaje } from "@/components/asistente/asistente-mensaje";
import { AsistenteSidebar } from "@/components/asistente/asistente-sidebar";
import { ComplementosCatalog } from "@/components/ajustes/complementos-catalog";
import { Portada } from "@/components/inicio/portada";
import { Alert } from "@/components/ui/alert";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";
import { Spinner } from "@/components/ui/spinner";
import { confirmar } from "@/lib/confirmar";
import {
  leerFotoParaElAsistente,
  preguntarAlAsistente,
  type Turno,
  type TurnoMarker,
} from "@/lib/actions/asistente";
import { progresoPara, type ProgresoAsistente } from "@/lib/asistente/capacidades";
import {
  compactarConversacion,
  mensajesDe,
  UMBRAL_COMPACTAR,
} from "@/lib/asistente/memoria";
import {
  archivarChat,
  borrarChat,
  leerChats,
  tituloDesdeTurnos,
  upsertChat,
  type ChatGuardado,
} from "@/lib/asistente/historial-local";
import { achicarFoto } from "@/lib/asistente/foto";
import type { ComplementoId } from "@/lib/complementos";
import { cn } from "@/lib/utils";
import type { ModeloDeIa } from "@/types";

type Props = {
  businessId: string;
  /** Lo que se ve mientras no hay charla: la portada de Inicio. */
  portada: Omit<React.ComponentProps<typeof Portada>, "onPreguntar" | "onFoto" | "onHistorial">;
  instalados: ComplementoId[];
  /** El servidor propio del negocio, si lo tiene encendido. Null = el de mezzi. */
  modelo: ModeloDeIa | null;
};

type Vista = "chat" | "complementos";

type EstadoProgreso = null | "leyendo" | "pensando" | "herramienta" | "compactando";

const BOTON_SUAVE =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-foreground/[0.13] bg-card px-3 text-xs font-semibold transition-colors hover:bg-foreground/5";

function esperar(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function LogoMarca({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- logo estático local
    <img src={src} alt="" width={14} height={14} className="size-3.5 object-contain" />
  );
}

function IconoMarker({
  nombre,
  logo,
}: {
  nombre?: TurnoMarker["icono"];
  logo?: string;
}) {
  if (logo) return <LogoMarca src={logo} />;
  if (nombre === "mail") return <Mail strokeWidth={1.75} />;
  if (nombre === "search") return <Search strokeWidth={1.75} />;
  if (nombre === "check") return <Check strokeWidth={1.75} />;
  if (nombre === "spinner") return <Spinner />;
  return null;
}

/**
 * La charla con Duu, como en la app: vive en Inicio. Sin mensajes se ve la
 * portada; al preguntar, el hilo aparece en el mismo sitio.
 */
export function AsistenteWorkspace({ businessId, portada, instalados, modelo }: Props) {
  const nuevoId = useId();
  const [chatId, setChatId] = useState(() => `chat-${nuevoId}`);
  const [chats, setChats] = useState<ChatGuardado[]>([]);
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<EstadoProgreso>(null);
  const [progreso, setProgreso] = useState<ProgresoAsistente | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sidebarAbierta, setSidebarAbierta] = useState(false);
  const [vista, setVista] = useState<Vista>("chat");
  const [iconoDe, setIconoDe] = useState<string | null>(null);
  const final = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const pensando = estado !== null;
  const vacio = turnos.length === 0 && !pensando;
  const enComplementos = vista === "complementos";
  const chatActual = chats.find((c) => c.id === chatId);
  const tieneMensajes = mensajesDe(turnos).length > 0;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync desde storage externo
    setChats(leerChats(businessId));
  }, [businessId]);

  useEffect(() => {
    final.current?.scrollIntoView({ behavior: "smooth" });
  }, [turnos, estado]);

  function persistir(id: string, siguientes: Turno[], fijado = false) {
    if (mensajesDe(siguientes).length === 0) return;
    const prev = leerChats(businessId).find((c) => c.id === id) ?? chats.find((c) => c.id === id);
    const next = upsertChat(businessId, {
      id,
      titulo: tituloDesdeTurnos(siguientes),
      turnos: siguientes,
      fijado: prev?.fijado ?? fijado,
      archivado: prev?.archivado ?? false,
      icono: prev?.icono,
    });
    setChats(next);
  }

  function nuevoChat() {
    if (mensajesDe(turnos).length > 0) {
      persistir(chatId, turnos);
    }
    const id = `chat-${Date.now()}`;
    setChatId(id);
    setTurnos([]);
    setTexto("");
    setError(null);
    setEstado(null);
    setVista("chat");
  }

  function abrirComplementos() {
    if (mensajesDe(turnos).length > 0) {
      persistir(chatId, turnos);
    }
    setVista("complementos");
  }

  function abrirChat(id: string) {
    if (id === chatId && vista === "chat") return;
    if (mensajesDe(turnos).length > 0) {
      persistir(chatId, turnos);
    }
    const found = leerChats(businessId).find((c) => c.id === id);
    if (!found) return;
    setChatId(found.id);
    setTurnos(found.turnos);
    setTexto("");
    setError(null);
    setEstado(null);
    setVista("chat");
  }

  function toggleFijado(id: string) {
    const lista = leerChats(businessId);
    const target = lista.find((c) => c.id === id);
    if (!target || target.archivado) return;
    const next = upsertChat(businessId, { ...target, fijado: !target.fijado });
    setChats(next);
  }

  function archivar(id: string) {
    if (mensajesDe(turnos).length > 0 && id === chatId) {
      persistir(chatId, turnos);
    }
    const next = archivarChat(businessId, id, true);
    setChats(next);
    if (id === chatId) nuevoChat();
  }

  function restaurar(id: string) {
    const next = archivarChat(businessId, id, false);
    setChats(next);
  }

  async function eliminar(id: string) {
    if (!(await confirmar({
      titulo: "¿Eliminar este chat?",
      detalle: "No se puede deshacer.",
      accion: "Eliminar chat",
      peligro: true,
    }))) return;
    const next = borrarChat(businessId, id);
    setChats(next);
    if (id === chatId) {
      const idNuevo = `chat-${Date.now()}`;
      setChatId(idNuevo);
      setTurnos([]);
      setTexto("");
      setError(null);
      setEstado(null);
      setVista("chat");
    }
  }

  function cambiarIcono(id: string, icono: string | undefined) {
    const target = leerChats(businessId).find((c) => c.id === id);
    if (!target) return;
    setChats(upsertChat(businessId, { ...target, icono }));
  }

  /** Lee la foto y manda lo que dice, a la vista: quien pregunta comprueba empresa y cargo. */
  async function enviarFoto(foto: File, pie: string) {
    if (pensando) return;
    setError(null);
    setEstado("leyendo");
    let r: { error?: string; lectura?: string };
    try {
      const datos = new FormData();
      datos.append("foto", await achicarFoto(foto));
      r = await leerFotoParaElAsistente(businessId, datos);
    } catch {
      r = { error: "No se pudo enviar la foto. Revisa tu conexión e inténtalo de nuevo." };
    }
    setEstado(null);
    if (!r.lectura) {
      setError(r.error ?? "No se pudo leer la foto.");
      return;
    }
    const escrito = pie.trim();
    await enviar(`${escrito ? `${escrito}\n\n` : ""}Te mando una foto. Dice:\n${r.lectura}`, escrito);
  }

  /** @param paraElProgreso lo que escribio la persona, si la pregunta trae ademas una foto leida. */
  async function enviar(preguntaCruda?: string, paraElProgreso?: string) {
    const pregunta = (preguntaCruda ?? texto).trim();
    if (!pregunta || pensando) return;

    setError(null);
    setTexto("");

    let hilo: Turno[] = [...turnos, { deLaPersona: true, texto: pregunta }];
    setTurnos(hilo);

    let historialParaApi = mensajesDe(hilo);

    if (historialParaApi.length > UMBRAL_COMPACTAR) {
      setEstado("compactando");
      await esperar(450);
      const resultado = compactarConversacion(hilo);
      if (resultado.compacto) {
        hilo = resultado.turnos;
        historialParaApi = resultado.historialParaApi;
        setTurnos(hilo);
        await esperar(280);
      }
    }

    setEstado("pensando");
    await esperar(280);

    const prog = progresoPara(paraElProgreso ?? pregunta, instalados);
    setProgreso(prog);
    if (prog.intent !== "general") {
      setEstado("herramienta");
      await esperar(420);
    }

    try {
      const historial = historialParaApi.slice(0, -1);
      const r = await preguntarAlAsistente(businessId, pregunta, historial);
      if (r.error) {
        setError(r.error);
        persistir(chatId, hilo);
        return;
      }
      // El marcador solo cuando de verdad hizo algo: "Gmail consultado",
      // "Agenda consultada". Sin herramienta de por medio caia en un "Listo"
      // que no dice nada y aparecia encima de CADA respuesta —hasta de un
      // "hola"—, que es ruido con aspecto de estado.
      const siguientes: Turno[] = [
        ...hilo,
        ...(prog.intent === "general"
          ? []
          : [
              {
                tipo: "marker" as const,
                icono: prog.icono,
                logo: prog.logo,
                texto: prog.listo,
              },
            ]),
        {
          deLaPersona: false,
          texto: r.respuesta ?? "",
          // Se guardan con el turno para que sigan ahi al reabrir el chat.
          ...(r.imagenes && r.imagenes.length > 0 ? { imagenes: r.imagenes } : {}),
        },
      ];
      setTurnos(siguientes);
      persistir(chatId, siguientes);
    } finally {
      setEstado(null);
      setProgreso(null);
    }
  }

  const menuChat =
    tieneMensajes || chatActual
      ? [
          ...(chatActual
            ? [
                {
                  label: "Cambiar icono",
                  onClick: () => setIconoDe(chatId),
                },
              ]
            : []),
          ...(chatActual?.archivado
            ? [
                {
                  label: "Restaurar chat",
                  onClick: () => restaurar(chatId),
                },
              ]
            : [
                {
                  label: "Archivar chat",
                  onClick: () => archivar(chatId),
                },
              ]),
          {
            label: "Eliminar chat",
            onClick: () => eliminar(chatId),
            destructive: true,
          },
        ]
      : [];

  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden bg-background">
      {sidebarAbierta && (
        <div className="absolute inset-0 z-40">
          <button
            type="button"
            className="absolute inset-0 bg-foreground/40"
            aria-label="Cerrar historial"
            onClick={() => setSidebarAbierta(false)}
          />
          <AsistenteSidebar
            className="absolute inset-y-0 left-0 shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
            chatId={chatId}
            chats={chats}
            vista={vista}
            onNuevoChat={nuevoChat}
            onAbrirComplementos={abrirComplementos}
            onAbrirChat={abrirChat}
            onToggleFijado={toggleFijado}
            onArchivar={archivar}
            onEliminar={eliminar}
            onRestaurar={restaurar}
            onElegirIcono={setIconoDe}
            onCerrar={() => setSidebarAbierta(false)}
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col bg-background">
        {vacio && !enComplementos ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-8">
            {error && <Alert variant="error">{error}</Alert>}
            <Portada
              {...portada}
              onPreguntar={(p) => void enviar(p)}
              onFoto={(foto, pie) => void enviarFoto(foto, pie)}
              onHistorial={chats.length > 0 ? () => setSidebarAbierta(true) : undefined}
            />
          </div>
        ) : (
          <>
        <header className="flex shrink-0 items-center gap-2.5 border-b border-border px-4 py-3 sm:px-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/duu.png" alt="" className="h-[30px] w-auto" />
          <div className="min-w-0">
            <h1 className="text-lg font-semibold leading-tight">{enComplementos ? "Complementos" : "Duu"}</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={() => setSidebarAbierta(true)} className={BOTON_SUAVE}>
              <History className="size-3.5" strokeWidth={1.6} aria-hidden />
              <span className="sr-only sm:not-sr-only">Historial</span>
            </button>
            <button type="button" onClick={nuevoChat} className={BOTON_SUAVE}>
              <SquarePen className="size-3.5" strokeWidth={1.6} aria-hidden />
              Nueva charla
            </button>
            {/*
              Que modelo contesta, a la vista y no en Ajustes.

              Quien conecta su propio servidor lo hace para que sus
              conversaciones no salgan de ahi, y esa garantia no se comprueba
              en otra pantalla: se comprueba donde se esta escribiendo. Sin
              esto, la unica forma de saberlo era deducirlo.
            */}
            {modelo && (
              <span
                className="hidden items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground sm:inline-flex"
                title={`Responde tu servidor: ${modelo.modelo} en ${modelo.baseUrl}`}
              >
                <Cpu className="size-3" aria-hidden />
                <span className="font-mono">{modelo.modelo}</span>
              </span>
            )}

            {!enComplementos && menuChat.length > 0 && (
              <DropdownMenu
                align="end"
                aria-label="Opciones del chat"
                trigger={<MoreVertical className="size-4" strokeWidth={1.6} aria-hidden />}
                items={menuChat}
              />
            )}
          </div>
        </header>

        {enComplementos ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            <div className="mx-auto w-full max-w-4xl">
              <ComplementosCatalog instalados={instalados} />
            </div>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-6">
              <div className="mx-auto flex min-h-full max-w-[720px] flex-col pb-4">
                  <div className="space-y-4 py-6">
                    {turnos.map((t, i) =>
                      t.tipo === "marker" ? (
                        <Marker
                          key={i}
                          variant={t.variante === "separator" ? "separator" : "default"}
                          role={t.shimmer || t.icono === "spinner" ? "status" : undefined}
                          className="py-1"
                        >
                          {t.logo || t.icono ? (
                            <MarkerIcon>
                              <IconoMarker nombre={t.icono} logo={t.logo} />
                            </MarkerIcon>
                          ) : null}
                          <MarkerContent className={t.shimmer ? "shimmer" : undefined}>{t.texto}</MarkerContent>
                        </Marker>
                      ) : t.deLaPersona ? (
                        <div key={i} className="flex justify-end">
                          <div
                            className={cn(
                              "max-w-[min(85%,42rem)] whitespace-pre-wrap px-3.5 py-2.5 text-sm leading-relaxed",
                              "rounded-2xl bg-[#3988e5]/[0.12] text-foreground",
                            )}
                          >
                            {t.texto}
                          </div>
                        </div>
                      ) : (
                        <div key={i} className="flex flex-col items-start">
                          <AsistenteMensaje texto={t.texto} />
                          <AsistenteImagenes businessId={businessId} imagenes={t.imagenes} />
                        </div>
                      ),
                    )}

                    {estado === "compactando" && (
                      <Marker role="status" className="py-1">
                        <MarkerIcon>
                          <Spinner />
                        </MarkerIcon>
                        <MarkerContent className="shimmer">Compactando conversacion...</MarkerContent>
                      </Marker>
                    )}
                    {estado === "leyendo" && (
                      <Marker role="status" className="py-1">
                        <MarkerIcon>
                          <Spinner />
                        </MarkerIcon>
                        <MarkerContent className="shimmer">Leyendo la foto...</MarkerContent>
                      </Marker>
                    )}
                    {estado === "pensando" && (
                      <Marker role="status" className="py-1">
                        <MarkerIcon>
                          <Spinner />
                        </MarkerIcon>
                        <MarkerContent className="shimmer">Pensando...</MarkerContent>
                      </Marker>
                    )}
                    {estado === "herramienta" && progreso && (
                      <Marker role="status" className="py-1">
                        <MarkerIcon>
                          {progreso.logo ? (
                            <LogoMarca src={progreso.logo} />
                          ) : (
                            <Search strokeWidth={1.75} />
                          )}
                        </MarkerIcon>
                        <MarkerContent className="shimmer">{progreso.buscando}</MarkerContent>
                      </Marker>
                    )}

                    <div ref={final} />
                  </div>
              </div>
            </div>

            <div className="shrink-0 px-4 pb-5 sm:px-6">
              {error && (
                <div className="mx-auto mb-3 max-w-[720px]">
                  <Alert variant="error">{error}</Alert>
                </div>
              )}
              <AsistenteComposer
                valor={texto}
                onChange={setTexto}
                onEnviar={() => void enviar()}
                onFoto={(foto) => void enviarFoto(foto, texto)}
                pensando={pensando}
                instalados={instalados}
                inputRef={inputRef}
              />
            </div>
          </>
        )}
          </>
        )}
      </div>
      {iconoDe && (
        <IconoChatDialog
          inicial={chats.find((c) => c.id === iconoDe)?.icono}
          onClose={() => setIconoDe(null)}
          onGuardar={(icono) => cambiarIcono(iconoDe, icono)}
        />
      )}
    </div>
  );
}
