"use client";

import { createContext, useContext, useOptimistic, type ReactNode } from "react";

import type { Message } from "@/types";

/**
 * El mensaje aparece en el hilo en cuanto se pulsa enviar.
 *
 * <h3>Por que</h3>
 *
 * Enviar un mensaje pasa por: el navegador hasta el servidor, el servidor
 * hasta el proveedor -WhatsApp, Instagram, el correo-, el proveedor hasta la
 * base, y de vuelta a pintar la pantalla entera con la lista y el hilo. Son
 * varios segundos en los que la caja se quedaba bloqueada con una ruedita y el
 * mensaje sin aparecer por ninguna parte. Quien atiende no sabe si salio, y lo
 * normal es volver a pulsar.
 *
 * Nada de eso se puede quitar -el orden es a proposito: primero el proveedor y
 * despues la base, para no dejar en la bandeja un mensaje que el cliente nunca
 * recibio-, pero no hay ninguna razon para que la persona lo espere mirando.
 * El mensaje se pinta ya, marcado como en camino, y cuando el servidor
 * responde se sustituye por el de verdad.
 *
 * <h3>Y si falla</h3>
 *
 * React descarta lo optimista en cuanto termina el envio, asi que un mensaje
 * que no salio desaparece solo: no queda nada en pantalla diciendo que se
 * envio algo que no se envio. El error y el texto recuperado los pone la caja
 * de respuesta, que es quien puede devolverle a la persona lo que escribio.
 */
export interface Borrador {
  texto: string;
  /** Una nota del equipo, que el cliente no ve. */
  nota: boolean;
  /** Nombre del adjunto, si va uno. El archivo no se previsualiza. */
  archivo?: string | null;
}

interface Envio {
  /** Lo guardado mas lo que va en camino, en orden. */
  mensajes: Message[];
  /**
   * Pinta el borrador en el hilo. Solo tiene efecto llamandolo dentro del
   * envio (la accion del formulario): fuera, React lo descarta enseguida.
   */
  encolar: (borrador: Borrador) => void;
}

const Contexto = createContext<Envio | null>(null);

export function EnvioOptimista({
  mensajes,
  children,
}: {
  mensajes: Message[];
  children: ReactNode;
}) {
  const [enPantalla, anadir] = useOptimistic(
    mensajes,
    (actuales: Message[], borrador: Borrador): Message[] => [
      ...actuales,
      {
        // No es un id del servidor y no debe parecerlo: nada lo busca, solo
        // sirve de clave mientras dura.
        id: `en-camino-${actuales.length}`,
        direction: "OUTBOUND",
        authorType: "HUMAN",
        authorId: null,
        content: borrador.texto || (borrador.archivo ?? null),
        subject: null,
        transcript: null,
        attachment: null,
        internal: borrador.nota,
        createdAt: new Date().toISOString(),
        pendiente: true,
      },
    ],
  );

  return (
    <Contexto.Provider value={{ mensajes: enPantalla, encolar: anadir }}>
      {children}
    </Contexto.Provider>
  );
}

/** Null fuera del hilo: entonces cada quien pinta lo que le pasaron. */
export function useEnvioOptimista(): Envio | null {
  return useContext(Contexto);
}
