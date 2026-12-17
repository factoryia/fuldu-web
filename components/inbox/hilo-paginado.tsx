"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { loadMessagesPageAction } from "@/lib/actions/inbox";
import type { Message, MessagePage } from "@/types";
import { EnvioOptimista } from "./envio-optimista";

/**
 * El hilo con historial a demanda.
 *
 * La primera pagina llega del servidor (los mensajes recientes). Al subir se
 * piden los anteriores y se anteponen sin mover lo que se estaba mirando,
 * igual que en WhatsApp. Un refresh del servidor -aviso en tiempo real-
 * actualiza la cola reciente y conserva lo ya cargado hacia atras.
 *
 * Envuelve {@link EnvioOptimista}: la caja de respuesta y el hilo miran los
 * mismos mensajes acumulados.
 */
type HiloCtx = {
  hasMore: boolean;
  cargando: boolean;
  error: string | null;
  hayMensajes: boolean;
  cargarMas: () => void;
};

const Ctx = createContext<HiloCtx | null>(null);

export function HiloPaginado({
  conversationId,
  inicial,
  children,
}: {
  conversationId: string;
  inicial: MessagePage;
  children: ReactNode;
}) {
  const [anteriores, setAnteriores] = useState<Message[]>([]);
  const [hasMore, setHasMore] = useState(inicial.hasMore);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enVuelo = useRef(false);

  // Solo al cambiar de hilo: un refresh del mismo no puede tirar lo ya
  // cargado hacia atras.
  useEffect(() => {
    setAnteriores([]);
    setHasMore(inicial.hasMore);
    setError(null);
  }, [conversationId]); // eslint-disable-line react-hooks/exhaustive-deps -- inicial del hilo nuevo

  const mensajes = useMemo(() => {
    const recientes = inicial.items;
    const ids = new Set(recientes.map((m) => m.id));
    return [...anteriores.filter((m) => !ids.has(m.id)), ...recientes];
  }, [anteriores, inicial.items]);

  // Si el servidor refresca la primera pagina y aun no se subi, sincronizar
  // hasMore; si ya hay anteriores, hasMore lo manda la ultima pagina pedida.
  useEffect(() => {
    if (anteriores.length === 0) setHasMore(inicial.hasMore);
  }, [inicial.hasMore, anteriores.length]);

  const cargarMas = useCallback(async () => {
    if (!hasMore || enVuelo.current || mensajes.length === 0) return;
    const primero = mensajes[0];
    if (!primero) return;

    enVuelo.current = true;
    setCargando(true);
    setError(null);

    const contenedor = document.querySelector("[data-thread-scroll]");
    const alturaAntes =
      contenedor instanceof HTMLElement ? contenedor.scrollHeight : 0;

    const r = await loadMessagesPageAction(conversationId, {
      before: primero.createdAt,
      beforeId: primero.id,
    });

    if (!r.ok) {
      setError(r.message);
      setCargando(false);
      enVuelo.current = false;
      return;
    }

    setAnteriores((prev) => {
      const vistos = new Set([...prev, ...mensajes].map((m) => m.id));
      return [...r.items.filter((m) => !vistos.has(m.id)), ...prev];
    });
    setHasMore(r.hasMore);
    setCargando(false);
    enVuelo.current = false;

    requestAnimationFrame(() => {
      if (!(contenedor instanceof HTMLElement)) return;
      const delta = contenedor.scrollHeight - alturaAntes;
      if (delta > 0) contenedor.scrollTop += delta;
    });
  }, [conversationId, hasMore, mensajes]);

  const ctx = useMemo(
    () => ({
      hasMore,
      cargando,
      error,
      hayMensajes: mensajes.length > 0,
      cargarMas: () => void cargarMas(),
    }),
    [hasMore, cargando, error, mensajes.length, cargarMas],
  );

  return (
    <Ctx.Provider value={ctx}>
      <EnvioOptimista mensajes={mensajes}>{children}</EnvioOptimista>
    </Ctx.Provider>
  );
}

/**
 * Senal al tope del scroll: al acercarse, pide la pagina anterior.
 *
 * Va DENTRO de `[data-thread-scroll]`, antes del hilo.
 */
export function CargarAnteriores() {
  const ctx = useContext(Ctx);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !ctx?.hasMore) return;

    const root = el.closest("[data-thread-scroll]");
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) ctx.cargarMas();
      },
      { root: root instanceof Element ? root : null, rootMargin: "160px 0px 0px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ctx]);

  if (!ctx) return null;

  return (
    <div ref={sentinel} className="flex min-h-px flex-col items-center gap-1 py-2">
      {ctx.cargando && (
        <p className="text-xs text-muted-foreground">Cargando mensajes anteriores...</p>
      )}
      {ctx.error && (
        <button
          type="button"
          onClick={ctx.cargarMas}
          className="text-xs text-destructive underline underline-offset-2"
        >
          {ctx.error} Reintentar
        </button>
      )}
      {!ctx.hasMore && ctx.hayMensajes && (
        <p className="text-xs text-subtle">Inicio de la conversacion</p>
      )}
    </div>
  );
}
