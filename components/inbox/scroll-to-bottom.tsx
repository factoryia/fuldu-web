"use client";

import { useEffect, useRef } from "react";

import { useEnvioOptimista } from "./envio-optimista";

/**
 * Lleva el hilo al ultimo mensaje.
 *
 * Solo baja si el asesor ya estaba abajo: si subio a leer algo anterior,
 * arrastrarle la vista al llegar un mensaje nuevo seria una molestia.
 */
export function ScrollToBottom({ dependency }: { dependency: string | number }) {
  const anchor = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  // Lo que va en camino tambien cuenta: si no, el mensaje recien escrito
  // aparece fuera de la vista y parece que no se envio.
  const enCamino = useEnvioOptimista()?.mensajes.length;

  useEffect(() => {
    const el = anchor.current;
    if (!el) return;

    const container = el.closest("[data-thread-scroll]");
    if (container instanceof HTMLElement && !first.current) {
      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      if (distanceFromBottom > 120) return;
    }

    el.scrollIntoView({ behavior: first.current ? "auto" : "smooth" });
    first.current = false;
  }, [dependency, enCamino]);

  return <div ref={anchor} />;
}
