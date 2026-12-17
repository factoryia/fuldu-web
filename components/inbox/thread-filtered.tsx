"use client";

import { useSearchParams } from "next/navigation";

import { MessageThread } from "./message-thread";
import { useEnvioOptimista } from "./envio-optimista";
import type { Message } from "@/types";

/**
 * El hilo, filtrado por lo que se busca dentro de la conversacion.
 *
 * Filtra sobre los mensajes que ya estan en la pantalla: buscar dentro de un
 * chat abierto es releer lo que uno recuerda haber visto, no consultar el
 * historial entero. Sin busqueda, pinta el hilo tal cual.
 */
export function ThreadFiltered({
  messages: delServidor,
  businessId,
  canal,
}: {
  messages: Message[];
  businessId?: string | null;
  /** Por donde va el hilo, para decir desde que app contesto el negocio. */
  canal?: string | null;
}) {
  // Lo que va en camino se pinta ya. Fuera del hilo no hay contexto, y
  // entonces vale lo que llego del servidor y nada mas.
  const messages = useEnvioOptimista()?.mensajes ?? delServidor;

  const buscado = (useSearchParams().get("buscar") ?? "").trim().toLowerCase();

  if (!buscado) {
    return <MessageThread messages={messages} businessId={businessId} canal={canal} />;
  }

  const encontrados = messages.filter((m) =>
    [m.content, m.transcript].some((t) => t?.toLowerCase().includes(buscado)),
  );

  return (
    <div>
      <p className="px-1 py-2 text-xs text-muted-foreground">
        {encontrados.length === 0
          ? `Ningun mensaje de este chat dice "${buscado}".`
          : `${encontrados.length} ${encontrados.length === 1 ? "mensaje" : "mensajes"} con "${buscado}".`}
      </p>
      {encontrados.length > 0 && (
        <MessageThread messages={encontrados} businessId={businessId} />
      )}
    </div>
  );
}
