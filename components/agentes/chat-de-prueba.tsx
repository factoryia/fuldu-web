"use client";

import { useCallback, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { FileText, History, Loader2, RotateCcw, Send } from "lucide-react";

import {
  escribirEnElChatDePruebaAction,
  mensajesDelChatDePruebaAction,
  nuevaConversacionDePruebaAction,
  pruebasAnterioresAction,
  type PaginaDePruebas,
  type PruebaAnterior,
  type ResultadoDelChat,
} from "@/lib/actions/chat-de-prueba";
import type { MensajeDePrueba } from "@/lib/api";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { inboxTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Cada cuanto se miran los mensajes mientras el agente esta contestando. */
const CADA = 1500;

/** Cuanto se sigue mirando despues del ultimo mensaje del cliente: el agente puede mandar varios. */
const MIRAR_DURANTE = 90_000;

const SUGERENCIAS = ["Hola, que productos tienen?", "Cuanto cuesta el envio a Bogota?", "Quiero hacer un pedido"];

/**
 * El chat de prueba: se escribe como un cliente y contesta el agente de
 * verdad, con sus herramientas (buscar productos, armar el pedido), como por
 * WhatsApp. No se le envia nada a nadie.
 *
 * Contesta aparte: la pantalla va leyendo los mensajes mientras el agente
 * trabaja, y deja de leer un rato despues del ultimo mensaje del cliente.
 *
 * Al lado quedan las pruebas anteriores: se abren aqui mismo y se puede seguir
 * escribiendo en ellas. En el celular ocupan el sitio del chat.
 */
export function ChatDePrueba({ businessId }: { businessId: string }) {
  const [conversacion, setConversacion] = useState<string | null>(null);
  const [mensajes, setMensajes] = useState<MensajeDePrueba[]>([]);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [mirandoHasta, setMirandoHasta] = useState(0);
  const [enviando, startEnvio] = useTransition();
  const [abriendo, setAbriendo] = useState(false);
  const [anteriores, setAnteriores] = useState<PruebaAnterior[] | null>(null);
  const [siguiente, setSiguiente] = useState<PaginaDePruebas["cursor"]>(null);
  const [errorDeAnteriores, setErrorDeAnteriores] = useState<string | null>(null);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [verAnteriores, setVerAnteriores] = useState(false);
  const fin = useRef<HTMLDivElement>(null);
  // Cual fue la ultima conversacion pedida: si se cambia a otra antes de que
  // conteste el servidor, lo que llegue tarde no se pinta en la nueva.
  const turno = useRef(0);

  const empezar = useCallback(async () => {
    const mio = ++turno.current;
    setError(null);
    setConversacion(null);
    setMensajes([]);
    setMirandoHasta(0);
    setAbriendo(false);
    setVerAnteriores(false);
    const r = await nuevaConversacionDePruebaAction(businessId);
    if (mio !== turno.current) return;
    if (r.ok) setConversacion(r.valor);
    else setError(r.message);
  }, [businessId]);

  useEffect(() => {
    void empezar();
  }, [empezar]);

  /** Pone las mas recientes arriba sin perder las que ya se habian cargado con "Ver mas". */
  const ponerRecientes = useCallback((r: ResultadoDelChat<PaginaDePruebas>) => {
    if (!r.ok) {
      setErrorDeAnteriores(r.message);
      return;
    }
    setErrorDeAnteriores(null);
    const recientes = new Set(r.valor.pruebas.map((p) => p.id));
    setAnteriores((antes) => [...r.valor.pruebas, ...(antes ?? []).filter((p) => !recientes.has(p.id))]);
  }, []);

  useEffect(() => {
    let vivo = true;
    void pruebasAnterioresAction(businessId).then((r) => {
      if (!vivo) return;
      ponerRecientes(r);
      if (r.ok) setSiguiente(r.valor.hayMas ? r.valor.cursor : null);
    });
    return () => {
      vivo = false;
    };
  }, [businessId, ponerRecientes]);

  async function cargarMas() {
    if (!siguiente || cargandoMas) return;
    setCargandoMas(true);
    const r = await pruebasAnterioresAction(businessId, siguiente);
    setCargandoMas(false);
    if (!r.ok) {
      setErrorDeAnteriores(r.message);
      return;
    }
    setErrorDeAnteriores(null);
    setAnteriores((antes) => {
      const vistas = new Set((antes ?? []).map((p) => p.id));
      return [...(antes ?? []), ...r.valor.pruebas.filter((p) => !vistas.has(p.id))];
    });
    setSiguiente(r.valor.hayMas ? r.valor.cursor : null);
  }

  async function abrir(anterior: string) {
    setVerAnteriores(false);
    if (anterior === conversacion) return;
    const mio = ++turno.current;
    setError(null);
    setTexto("");
    setMensajes([]);
    setMirandoHasta(0);
    setConversacion(anterior);
    setAbriendo(true);
    const r = await mensajesDelChatDePruebaAction(businessId, anterior);
    if (mio !== turno.current) return;
    setAbriendo(false);
    if (r.ok) setMensajes(r.valor);
    else setError(r.message);
  }

  // Mientras el agente puede estar contestando, se leen los mensajes.
  useEffect(() => {
    if (!conversacion || mirandoHasta === 0) return;
    let vivo = true;
    const leer = async () => {
      if (!vivo) return;
      const r = await mensajesDelChatDePruebaAction(businessId, conversacion);
      if (vivo && r.ok) setMensajes(r.valor);
      if (vivo && Date.now() < mirandoHasta) setTimeout(leer, CADA);
    };
    const t = setTimeout(leer, CADA);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [businessId, conversacion, mirandoHasta]);

  useEffect(() => {
    // jsdom no tiene scrollIntoView; en el navegador si.
    fin.current?.scrollIntoView?.({ block: "end" });
  }, [mensajes.length]);

  function enviar(contenido: string) {
    const limpio = contenido.trim();
    if (!limpio || !conversacion) return;
    startEnvio(async () => {
      setError(null);
      const r = await escribirEnElChatDePruebaAction(businessId, conversacion, limpio);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setTexto("");
      setMensajes(r.valor);
      setMirandoHasta(Date.now() + MIRAR_DURANTE);
      void pruebasAnterioresAction(businessId).then(ponerRecientes);
    });
  }

  function alEnviar(e: FormEvent) {
    e.preventDefault();
    enviar(texto);
  }

  const ultimo = mensajes[mensajes.length - 1];
  const esperando = mirandoHasta > Date.now() && (!ultimo || ultimo.delCliente);

  return (
    <div className="flex h-[calc(100dvh-14rem)] min-h-[28rem] overflow-hidden rounded-xl border border-border bg-card">
      <div className={cn("min-w-0 flex-1 flex-col lg:flex", verAnteriores ? "hidden" : "flex")}>
        <div className="flex flex-col gap-2 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-medium">Cliente de prueba</p>
            <p className="text-xs text-muted-foreground">
              Contesta el agente como por WhatsApp, con tus productos de verdad. No se le envia nada a nadie.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-1.5">
            <Button size="sm" variant="outline" className="lg:hidden" onClick={() => setVerAnteriores(true)}>
              <History className="size-4" aria-hidden />
              Pruebas anteriores
            </Button>
            <Button size="sm" variant="outline" onClick={() => void empezar()} disabled={enviando}>
              <RotateCcw className="size-4" aria-hidden />
              Nueva conversacion
            </Button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-muted/30 px-4 py-4" aria-live="polite">
          {abriendo && <p className="pt-8 text-center text-sm text-muted-foreground">Abriendo la prueba...</p>}
          {mensajes.length === 0 && !abriendo && (
            <div className="mx-auto max-w-sm space-y-3 pt-8 text-center text-sm text-muted-foreground">
              <p>Escribe lo que preguntaria un cliente.</p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGERENCIAS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => enviar(s)}
                    disabled={enviando || !conversacion}
                    className="rounded-full border border-border bg-background px-3 py-1 text-xs hover:bg-muted"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {mensajes.map((m) => (
            <div key={m.id} className={m.delCliente ? "flex justify-end" : "flex justify-start"}>
              <div
                className={
                  m.delCliente
                    ? "max-w-[80%] rounded-2xl rounded-br-sm bg-primary-solid px-3 py-2 text-sm text-primary-foreground"
                    : "max-w-[80%] rounded-2xl rounded-bl-sm border border-border bg-background px-3 py-2 text-sm"
                }
              >
                {m.foto && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.foto} alt="" className="mb-2 max-h-64 w-full rounded-lg object-contain" />
                )}
                {m.archivo && (
                  <p className="mb-1 flex items-center gap-1 text-xs opacity-80">
                    <FileText className="size-3.5" aria-hidden />
                    {m.archivo}
                  </p>
                )}
                {m.texto && <p className="whitespace-pre-wrap break-words">{m.texto}</p>}
              </div>
            </div>
          ))}
          {esperando && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden />
                El agente esta escribiendo...
              </div>
            </div>
          )}
          <div ref={fin} />
        </div>

        {error && (
          <div className="px-4 pt-3">
            <Alert variant="error">{error}</Alert>
          </div>
        )}

        <form onSubmit={alEnviar} className="flex items-end gap-2 border-t border-border p-3">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                enviar(texto);
              }
            }}
            rows={1}
            maxLength={4096}
            placeholder="Escribe como si fueras un cliente..."
            aria-label="Mensaje del cliente de prueba"
            className="admin-control max-h-32 min-h-10 flex-1 resize-none py-2 text-sm"
            disabled={!conversacion || abriendo}
          />
          <Button type="submit" disabled={enviando || abriendo || !texto.trim() || !conversacion} aria-label="Enviar">
            {enviando ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
          </Button>
        </form>
      </div>

      <aside
        aria-label="Pruebas anteriores"
        className={cn(
          "w-full shrink-0 flex-col border-border lg:flex lg:w-72 lg:border-l",
          verAnteriores ? "flex" : "hidden",
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h2 className="font-medium">Pruebas anteriores</h2>
          <Button size="sm" variant="outline" className="lg:hidden" onClick={() => setVerAnteriores(false)}>
            Volver al chat
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {errorDeAnteriores && <Alert variant="error">{errorDeAnteriores}</Alert>}
          {anteriores === null && !errorDeAnteriores && (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">Cargando...</p>
          )}
          {anteriores?.length === 0 && (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">
              Aqui quedan las pruebas que hagas, para volver a verlas cuando quieras.
            </p>
          )}
          <ul className="space-y-0.5">
            {anteriores?.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => void abrir(p.conversacion)}
                  disabled={enviando}
                  aria-current={p.conversacion === conversacion ? "true" : undefined}
                  className={cn(
                    "w-full rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted",
                    p.conversacion === conversacion && "bg-muted",
                  )}
                >
                  <span className="block text-xs text-muted-foreground">{inboxTime(p.cuando)}</span>
                  <span className="line-clamp-2 break-words text-sm">{p.ultimo?.trim() || "Prueba sin texto"}</span>
                </button>
              </li>
            ))}
          </ul>
          {siguiente && (
            <Button size="sm" variant="ghost" className="mt-1 w-full" onClick={() => void cargarMas()} disabled={cargandoMas}>
              {cargandoMas ? "Cargando..." : "Ver mas"}
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}
