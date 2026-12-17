"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  Check,
  Cpu,
  Mail,
  MoreVertical,
  PanelLeft,
  Search,
  Sparkles,
} from "lucide-react";

import { AsistenteComposer } from "@/components/asistente/asistente-composer";
import { IconoChatDialog } from "@/components/asistente/asistente-icono";
import { AsistenteImagenes } from "@/components/asistente/asistente-imagenes";
import { AsistenteMensaje } from "@/components/asistente/asistente-mensaje";
import { AsistenteSidebar } from "@/components/asistente/asistente-sidebar";
import { ComplementosCatalog } from "@/components/ajustes/complementos-catalog";
import { Alert } from "@/components/ui/alert";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";
import { Spinner } from "@/components/ui/spinner";
import { preguntarAlAsistente, type Turno, type TurnoMarker } from "@/lib/actions/asistente";
import {
  progresoPara,
  sugerenciasPara,
  subtituloVacio,
  nombresInstalados,
  type ProgresoAsistente,
} from "@/lib/asistente/capacidades";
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
import type { ComplementoId } from "@/lib/complementos";
import { COMPLEMENTOS } from "@/lib/complementos";
import { cn } from "@/lib/utils";
import type { ModeloDeIa } from "@/types";

type Props = {
  businessId: string;
  nombre: string;
  instalados: ComplementoId[];
  /** El servidor propio del negocio, si lo tiene encendido. Null = el de mezzi. */
  modelo: ModeloDeIa | null;
};

type Vista = "chat" | "complementos";

type EstadoProgreso = null | "pensando" | "herramienta" | "compactando";

function saludo(): string {
  const h = new Date().getHours();
  if (h < 12) return "Buenos dias";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

function primerNombre(nombre: string) {
  return nombre.trim().split(/\s+/)[0] || nombre;
}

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

function logosHeader(instalados: ComplementoId[]) {
  return instalados
    .map((id) => COMPLEMENTOS.find((c) => c.id === id))
    .filter((c): c is (typeof COMPLEMENTOS)[number] => Boolean(c));
}

/**
 * Espacio de trabajo del asistente: sidebar tipo ChatGPT + hilo al centro.
 */
export function AsistenteWorkspace({ businessId, nombre, instalados, modelo }: Props) {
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
  const sugerencias = sugerenciasPara(instalados);
  const etiquetas = nombresInstalados(instalados);
  const logos = logosHeader(instalados);
  const chatActual = chats.find((c) => c.id === chatId);
  const tieneMensajes = mensajesDe(turnos).length > 0;

  useEffect(() => {
    const lista = leerChats(businessId);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync desde storage externo
    setChats(lista);
    const ultimo = lista.find((c) => !c.archivado) ?? lista[0];
    if (ultimo && mensajesDe(ultimo.turnos).length > 0) {
      setChatId(ultimo.id);
      setTurnos(ultimo.turnos);
    }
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
    inputRef.current?.focus();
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

  function eliminar(id: string) {
    if (!window.confirm("¿Eliminar este chat? No se puede deshacer.")) return;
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

  async function enviar(preguntaCruda?: string) {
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

    const prog = progresoPara(pregunta, instalados);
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
    <div className="flex min-h-0 flex-1 overflow-hidden bg-background">
      <AsistenteSidebar
        className="hidden lg:flex"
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
      />

      {sidebarAbierta && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-foreground/40"
            aria-label="Cerrar menu"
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
        <header className="flex h-14 shrink-0 items-center gap-2 px-3 sm:px-5">
          <button
            type="button"
            onClick={() => setSidebarAbierta(true)}
            className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground lg:hidden"
            aria-label="Abrir menu"
          >
            <PanelLeft className="size-[18px]" strokeWidth={1.75} aria-hidden />
          </button>
          <p className="truncate text-sm text-muted-foreground">
            {enComplementos ? "Complementos" : vacio ? "Asistente" : tituloDesdeTurnos(turnos)}
          </p>
          <div className="ml-auto flex items-center gap-1.5">
            <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
              {logos.length > 0 ? (
                <span className="inline-flex items-center -space-x-1.5">
                  {logos.slice(0, 3).map((c) => (
                    <span
                      key={c.id}
                      className="flex size-5 items-center justify-center rounded-full border border-border bg-background"
                      title={c.nombre}
                    >
                      <LogoMarca src={c.logo} />
                    </span>
                  ))}
                </span>
              ) : (
                <Mail className="size-3.5" aria-hidden />
              )}
              {etiquetas.length > 0
                ? etiquetas.length <= 2
                  ? etiquetas.join(" · ")
                  : `${etiquetas.length} herramientas`
                : "Sin herramientas"}
            </span>
            {/*
              Que modelo contesta, a la vista y no en Ajustes.

              Quien conecta su propio servidor lo hace para que sus
              conversaciones no salgan de ahi, y esa garantia no se comprueba
              en otra pantalla: se comprueba donde se esta escribiendo. Sin
              esto, la unica forma de saberlo era deducirlo.
            */}
            <span
              className="hidden items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground sm:inline-flex"
              title={
                modelo
                  ? `Responde tu servidor: ${modelo.modelo} en ${modelo.baseUrl}`
                  : "Responde el modelo de mezzi. Puedes conectar el tuyo en Ajustes -> Modelo de IA."
              }
            >
              <Cpu className="size-3" aria-hidden />
              <span className="font-mono">{modelo ? modelo.modelo : "mezzi"}</span>
            </span>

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
              <div className="mx-auto flex min-h-full max-w-4xl flex-col pb-4">
                {vacio ? (
                  <div className="flex flex-1 flex-col items-center justify-center px-2 py-10 text-center">
                    <div className="flex size-15 items-center justify-center rounded-full border border-border bg-background shadow-sm">
                      <Sparkles className="size-6 text-foreground" strokeWidth={1.5} aria-hidden />
                    </div>
                    <h2 className="mt-7 text-[2rem] font-semibold leading-[1.15] tracking-[-0.04em] sm:text-[2.5rem]">
                      <span className="text-foreground">{saludo()}, </span>
                      <span className="text-muted-foreground">{primerNombre(nombre)}</span>
                    </h2>
                    <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted-foreground">
                      {subtituloVacio(instalados)}
                    </p>

                    <ul className="mt-8 grid w-full max-w-2xl gap-3 sm:grid-cols-3">
                      {sugerencias.map((s) => (
                        <li key={s.titulo + s.texto}>
                          <button
                            type="button"
                            onClick={() => {
                              if (!s.texto.trim()) {
                                abrirComplementos();
                                return;
                              }
                              void enviar(s.texto);
                            }}
                            className="flex h-full w-full flex-col rounded-2xl border border-border bg-background/80 p-3.5 text-left transition-colors duration-150 hover:bg-accent/50"
                          >
                            <span className="flex size-7 items-center justify-center rounded-lg border border-border bg-background">
                              <Sparkles className="size-3.5" strokeWidth={1.75} aria-hidden />
                            </span>
                            <span className="mt-2.5 text-sm font-semibold tracking-tight text-foreground">
                              {s.titulo}
                            </span>
                            <span className="mt-1 flex-1 text-xs leading-snug text-muted-foreground">
                              {s.detalle}
                            </span>
                            <span className="mt-3 inline-flex h-8 w-full items-center justify-center rounded-full border border-border bg-background text-xs font-medium transition-colors hover:bg-accent">
                              {s.texto.trim() ? "Empezar" : "Conectar"}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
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
                              "max-w-[min(100%,42rem)] whitespace-pre-wrap px-4 py-3 text-[15px] leading-relaxed",
                              "rounded-[1.25rem] rounded-br-md bg-primary text-primary-foreground",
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
                )}
              </div>
            </div>

            <div className="shrink-0 px-4 pb-5 sm:px-6">
              {error && (
                <div className="mx-auto mb-3 max-w-4xl">
                  <Alert variant="error">{error}</Alert>
                </div>
              )}
              <AsistenteComposer
                valor={texto}
                onChange={setTexto}
                onEnviar={() => void enviar()}
                pensando={pensando}
                instalados={instalados}
                inputRef={inputRef}
              />
              <p className="mx-auto mt-2 max-w-4xl text-center text-[11px] text-subtle">
                El asistente usa las herramientas conectadas. La conversacion se compacta sola si crece mucho.
              </p>
            </div>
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
