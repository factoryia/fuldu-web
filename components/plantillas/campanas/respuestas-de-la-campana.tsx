"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";

import {
  elegirEventoDeCampanaAction,
  guardarMensajeDeCampanaAction,
  respuestasDeCampanaAction,
} from "@/lib/actions/respuestas-de-campanas";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SelectNative } from "@/components/ui/select-native";
import type { Evento, RespuestasDeCampana } from "@/types";

const RESPUESTA = { SI: "Sí", NO: "No", OTRA: "Otra" } as const;

/**
 * Lo que contestaron a la campaña (Pachamama, 12 nov 2026, Felipe): cuántos
 * dijeron sí, no u otra cosa, con un clic a Chats filtrado; y el evento que
 * mezzi le manda solo al que dice que sí (foto e información), que se puede
 * cambiar en cualquier momento.
 *
 * Pachamama, 18 nov 2026: la fase 2 tambien puede ser un mensaje propio (el
 * "ataque" de las plantillas de URVIBE): la plantilla pregunta "¿me confirmas
 * cuando leas?" y, a lo que conteste (menos un no), mezzi le manda este texto
 * con su nombre en [Nombre]. El agente no contesta ese mensaje.
 */
export function RespuestasDeLaCampana({ businessId, campaignId }: { businessId: string; campaignId: string }) {
  const [datos, setDatos] = useState<RespuestasDeCampana | null>(null);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [guardando, start] = useTransition();
  const [mensaje, setMensaje] = useState("");
  const [mensajeGuardado, setMensajeGuardado] = useState(false);

  useEffect(() => {
    let vivo = true;
    void respuestasDeCampanaAction(businessId, campaignId).then((r) => {
      if (!vivo) return;
      if (r.ok) {
        setDatos(r.valor.respuestas);
        setMensaje(r.valor.respuestas.mensajeSiResponden ?? "");
        // Los que no han pasado (o el ya elegido, aunque haya pasado).
        const ayer = Date.now() - 86_400_000;
        setEventos(r.valor.eventos.filter((e) =>
          new Date(e.startsAt).getTime() > ayer || e.id === r.valor.respuestas.eventoSiResponden));
      } else setError(r.mensaje);
    });
    return () => {
      vivo = false;
    };
  }, [businessId, campaignId]);

  function elegir(eventId: string) {
    setError(null);
    setGuardado(false);
    start(async () => {
      const r = await elegirEventoDeCampanaAction(businessId, campaignId, eventId || null);
      if (r.ok) {
        setDatos(r.valor);
        setGuardado(true);
      } else setError(r.mensaje);
    });
  }

  function guardarMensaje() {
    setError(null);
    setGuardado(false);
    setMensajeGuardado(false);
    start(async () => {
      const r = await guardarMensajeDeCampanaAction(businessId, campaignId, mensaje);
      if (r.ok) {
        setDatos(r.valor);
        setMensaje(r.valor.mensajeSiResponden ?? "");
        setMensajeGuardado(true);
      } else setError(r.mensaje);
    });
  }

  if (!datos) return error ? <Alert variant="error">{error}</Alert> : null;

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4" aria-label="Respuestas a la campaña">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto text-sm font-medium">Respuestas</h3>
        <Filtro href={datos.filtroSi} texto={`Dijeron sí: ${datos.si}`} clase="border-[var(--success)] text-[var(--success)]" />
        <Filtro href={datos.filtroNo} texto={`Dijeron no: ${datos.no}`} clase="border-border text-muted-foreground" />
        <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
          Otra cosa: {datos.otra}
        </span>
      </div>

      <label className="block space-y-1">
        <span className="block text-xs font-medium text-muted-foreground">
          Al que responda que sí, enviarle este evento (foto e información)
        </span>
        <SelectNative
          aria-label="Evento para los que dicen que sí"
          value={datos.eventoSiResponden ?? ""}
          disabled={guardando}
          onChange={(e) => elegir(e.target.value)}
        >
          <option value="">No enviar nada (lo atiende el agente)</option>
          {eventos.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </SelectNative>
        <span className="block text-xs text-muted-foreground">
          Se envían la foto del evento y su descripción (pon ahí los artistas invitados). Puedes cambiarlo cuando
          quieras: vale para las respuestas que lleguen desde ahora.
        </span>
      </label>
      {guardado && <p className="text-xs text-[var(--success)]">Guardado.</p>}

      <div className="space-y-1">
        <label htmlFor={`mensaje-${campaignId}`} className="block text-xs font-medium text-muted-foreground">
          Al que conteste (menos un «no»), enviarle este mensaje (fase 2)
        </label>
        <textarea
          id={`mensaje-${campaignId}`}
          aria-label="Mensaje para los que contestan"
          className="min-h-24 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          maxLength={1000}
          value={mensaje}
          disabled={guardando}
          placeholder="Ej.: Cierro la caja de encargos el 30 de noviembre. Avísame si te hace falta algo, [Nombre]."
          onChange={(e) => {
            setMensaje(e.target.value);
            setMensajeGuardado(false);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-xs text-muted-foreground">
            [Nombre] se cambia por el nombre del cliente. Escribe la fecha o el descuento de verdad. El agente no
            contesta ese mensaje; lo que el cliente escriba después sí. Vacío: no se envía nada.
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={guardarMensaje}
            disabled={guardando || mensaje.trim() === (datos.mensajeSiResponden ?? "")}
          >
            Guardar mensaje
          </Button>
        </div>
        {mensajeGuardado && <p className="text-xs text-[var(--success)]">Mensaje guardado.</p>}
      </div>
      {error && <Alert variant="error">{error}</Alert>}

      {datos.respuestas.length > 0 && (
        <details>
          <summary className="cursor-pointer text-xs underline underline-offset-4">
            Ver quién respondió ({datos.respuestas.length})
          </summary>
          <ul className="mt-2 max-h-72 divide-y divide-border overflow-y-auto rounded-lg border border-border text-sm">
            {datos.respuestas.map((r) => (
              <li key={r.conversationId} className="flex items-center justify-between gap-3 px-3 py-1.5">
                <Link href={`/inbox/${r.conversationId}`} className="min-w-0 truncate underline underline-offset-2">
                  {r.contacto}
                </Link>
                <span className="shrink-0 text-xs text-muted-foreground">{RESPUESTA[r.respuesta]}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function Filtro({ href, texto, clase }: { href: string | null; texto: string; clase: string }) {
  if (!href) {
    return <span className={`rounded-full border px-3 py-1 text-xs ${clase}`}>{texto}</span>;
  }
  return (
    <Link href={`/inbox?filtro=${href}`} className={`rounded-full border px-3 py-1 text-xs font-medium underline-offset-2 hover:underline ${clase}`}>
      {texto} · ver en Chats
    </Link>
  );
}
