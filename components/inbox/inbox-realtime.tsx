"use client";

import { avisarEnVivo } from "./punto-en-vivo";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { esLecturaPropia } from "./lectura-propia";
import { sonarMensajeNuevo } from "@/lib/inbox-sound";

/**
 * Mantiene la bandeja al dia.
 *
 * Sustituye al sondeo cada 10 s, que era lo que hacia que un mensaje tardara en
 * aparecer. Ahora el servidor avisa y la pantalla se refresca en cuanto llega
 * el aviso.
 *
 * Tres decisiones que conviene entender:
 *
 *  - **El aviso no trae el mensaje**, solo dice que algo cambio. La pantalla
 *    responde con `router.refresh()`, que vuelve a pedir los Server Components
 *    sin perder el texto que el asesor este escribiendo ni el scroll. Asi el
 *    canal nunca transporta datos de clientes y no hay dos caminos por los que
 *    la informacion pueda llegar distinta.
 *
 *  - **El sondeo no desaparece**, solo se espacia mucho (60 s). Es la red de
 *    seguridad para cuando el canal se cae, un proxy corta la conexion o el
 *    portatil vuelve de suspension: mas vale tarde que nunca.
 *
 *  - **Reconexion con espera creciente.** Si el backend esta caido, insistir
 *    cada segundo solo empeora las cosas; se sube hasta 30 s.
 *
 *  - **Eco de marcar leido.** Abrir un chat avisa al canal; si refrescaramos
 *    por ese eco, cada click costaria otra pasada completa del layout (15 s+
 *    en produccion). Esas lecturas propias se ignoran: la lista ya se
 *    actualizo en local.
 */
/**
 * Traza del canal en la consola.
 *
 * Se deja encendida a proposito. Es una conexion persistente que puede caerse
 * sin que se note -y cuyo sintoma, "los mensajes tardan", se confunde con
 * cualquier otra cosa-, asi que poder abrir la consola y ver si esta viva
 * ahorra media hora de conjeturas. Son cuatro lineas de ciclo de vida, no un
 * volcado de cada mensaje.
 */
const traza = (mensaje: string, ...datos: unknown[]) =>
  console.info(`%c[bandeja]%c ${mensaje}`, "color:#765cf6;font-weight:600", "", ...datos);

function avisoDelServidor(raw: string): { conversationId: string; kind: string } {
  try {
    const data = JSON.parse(raw) as { conversationId?: string; kind?: string };
    return {
      conversationId: typeof data.conversationId === "string" ? data.conversationId : "",
      kind: typeof data.kind === "string" ? data.kind : "changed",
    };
  } catch {
    return { conversationId: "", kind: "changed" };
  }
}

export function InboxRealtime({ fallbackSeconds = 60 }: { fallbackSeconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    /*
      Todo el estado vive en variables locales del efecto, NO en refs.

      Con refs compartidos habia una carrera real: `conectar()` es asincrono, y
      entre pedir el ticket y abrir el socket puede haberse desmontado y vuelto
      a montar el componente (en desarrollo pasa siempre; en produccion, cada
      vez que se sale de la bandeja y se vuelve). La limpieza del primer
      montaje ponia la bandera a false, el segundo la devolvia a true, y al
      resolverse el fetch del primero se encontraba via libre y abria un socket
      que ya nadie cerraba. Medido: dos conexiones vivas tras una ida y vuelta.

      Con variables locales, cada ejecucion del efecto tiene su propia bandera y
      su propio socket, y su limpieza cierra exactamente lo que ella abrio.
    */
    let cancelado = false;
    let socket: WebSocket | null = null;
    let reintento: ReturnType<typeof setTimeout> | null = null;
    let refresco: ReturnType<typeof setTimeout> | null = null;
    let espera = 1000;

    const programarReintento = () => {
      if (cancelado || reintento) return;
      reintento = setTimeout(() => {
        reintento = null;
        espera = Math.min(espera * 2, 30_000);
        conectar();
      }, espera);
    };

    const conectar = async () => {
      if (cancelado) return;

      try {
        const res = await fetch("/api/realtime/ticket", { method: "POST" });
        if (!res.ok) throw new Error(`el servidor no dio ticket (HTTP ${res.status})`);

        const { url, ticket, expiresInSeconds } = (await res.json()) as {
          url: string;
          ticket: string;
          expiresInSeconds: number;
        };
        if (cancelado) return;

        traza(`ticket recibido (vale ${expiresInSeconds}s) — abriendo ${url}`);

        const desde = performance.now();
        const ws = new WebSocket(`${url}?ticket=${encodeURIComponent(ticket)}`);

        // El desmontaje pudo ocurrir entre el `await` y esta linea: si es asi,
        // este socket no lo cerraria nadie mas.
        if (cancelado) {
          ws.close();
          return;
        }
        socket = ws;

        ws.onopen = () => {
          avisarEnVivo(true);
          espera = 1000;
          traza(
            `CONECTADO por WebSocket en ${Math.round(performance.now() - desde)} ms. ` +
              "El sondeo pasa a ser solo red de seguridad.",
          );
        };

        ws.onmessage = (ev) => {
          const { conversationId: id, kind } = avisoDelServidor(String(ev.data ?? ""));
          if (id && esLecturaPropia(id)) {
            traza("aviso de lectura propia — sin refrescar la bandeja");
            return;
          }
          // Solo mensajes del cliente: contestar, etiquetar o marcar leido no
          // deben sonar. El kind lo manda el backend; avisos viejos sin kind
          // se tratan como "changed" y refrescan en silencio.
          if (kind === "inbound") sonarMensajeNuevo();
          // Varios avisos seguidos (marcar 50, o el sondeo de correo) no
          // pueden disparar N recargas: cada una pide la bandeja entera.
          traza("aviso del servidor — refrescando la bandeja");
          if (refresco) clearTimeout(refresco);
          refresco = setTimeout(() => {
            refresco = null;
            if (!cancelado) router.refresh();
          }, 1500);
        };

        ws.onclose = (e) => {
          if (socket === ws) socket = null;
          if (cancelado) return;
          avisarEnVivo(false);
          traza(
            `canal cerrado (codigo ${e.code}${e.reason ? `: ${e.reason}` : ""}). ` +
              `Reintento en ${Math.round(espera / 1000)}s.`,
          );
          programarReintento();
        };

        // `onerror` no trae informacion util en un WebSocket del navegador; el
        // cierre viene siempre detras y es ahi donde se reintenta.
        ws.onerror = () => ws.close();
      } catch (e) {
        if (cancelado) return;
        traza(
          `sin canal (${e instanceof Error ? e.message : "error"}). ` +
            `Se sigue con el sondeo cada ${fallbackSeconds}s.`,
        );
        programarReintento();
      }
    };

    conectar();

    // Red de seguridad. Solo con la pestana visible: nadie necesita datos
    // frescos de una bandeja que no esta mirando.
    const sondeo = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, fallbackSeconds * 1000);

    // Al volver a la pestana se refresca y, si el canal murio mientras tanto,
    // se levanta sin esperar al siguiente reintento.
    const alVolver = () => {
      if (document.visibilityState !== "visible") return;
      router.refresh();
      if (!socket) conectar();
    };
    document.addEventListener("visibilitychange", alVolver);

    return () => {
      cancelado = true;
      clearInterval(sondeo);
      if (refresco) clearTimeout(refresco);
      document.removeEventListener("visibilitychange", alVolver);
      if (reintento) clearTimeout(reintento);
      socket?.close();
      socket = null;
    };
  }, [router, fallbackSeconds]);

  return null;
}
