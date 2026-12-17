"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ExternalLink } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import type { Resultado } from "@/lib/actions/segmentacion";
import { ESTADO_DEL_CHAT, etiquetasQueCoinciden, momentoLegible } from "@/lib/segmentacion";
import type { Message, SegmentConversation } from "@/types";

/**
 * Revisar un chat del resultado sin salir de /plantillas.
 *
 * Es un panel encima de la lista: la busqueda y la seleccion siguen ahi debajo,
 * intactas, al cerrarlo. Solo LEE: pide los ultimos mensajes con el mismo GET
 * que la bandeja usa para pintar el hilo, que no lo marca como leido ni lo
 * asigna. El enlace a la bandeja es otra cosa, y lo dice: abrir el hilo alli
 * si lo marca como visto, como siempre.
 */
export function InspeccionDelChat({
  chat,
  etiquetasBuscadas,
  rango,
  seleccionado,
  puedeSeleccionar,
  onAlternar,
  onCerrar,
  cargarMensajes,
}: {
  chat: SegmentConversation;
  etiquetasBuscadas: string[];
  /**
   * Los dias buscados, ya para leer ("1 oct 2026 al 21 oct 2026"); null si el
   * chat se encontro por nombre o numero para agregarlo a mano.
   */
  rango: string | null;
  seleccionado: boolean;
  puedeSeleccionar: boolean;
  onAlternar: () => void;
  onCerrar: () => void;
  cargarMensajes: (conversationId: string) => Promise<Resultado<Message[]>>;
}) {
  const [mensajes, setMensajes] = useState<Message[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inicio = useRef<HTMLDivElement>(null);

  // Al abrir, el foco entra en el panel: con el teclado, si se quedara en el
  // boton de la lista, el siguiente Tab recorreria lo que hay debajo.
  useEffect(() => {
    inicio.current?.focus();
  }, []);

  useEffect(() => {
    let vigente = true;
    void cargarMensajes(chat.id).then((r) => {
      if (!vigente) return;
      if (r.ok) setMensajes(r.valor);
      else setError(r.mensaje);
    });
    return () => {
      vigente = false;
    };
  }, [chat.id, cargarMensajes]);

  const coinciden = etiquetasQueCoinciden(chat, etiquetasBuscadas);

  return (
    <Drawer
      open
      onClose={onCerrar}
      title={chat.name}
      footer={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={seleccionado ? "outline" : "primary"}
            onClick={onAlternar}
            disabled={!puedeSeleccionar}
          >
            {seleccionado ? "Quitar de la seleccion" : "Incluir en la seleccion"}
          </Button>
          <a
            href={`/inbox/${chat.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            Abrir en la bandeja
            <ExternalLink className="size-3.5" aria-hidden />
            <span className="sr-only">(se abre en otra pestana y lo marca como visto)</span>
          </a>
        </div>
      }
    >
      <div ref={inicio} tabIndex={-1} className="space-y-5 text-sm outline-none">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
          {chat.phone && (
            <>
              <dt className="text-muted-foreground">Telefono</dt>
              <dd className="font-mono text-xs leading-5">{chat.phone}</dd>
            </>
          )}
          <dt className="text-muted-foreground">Estado</dt>
          <dd>{ESTADO_DEL_CHAT[chat.status] ?? chat.status}</dd>
          {chat.channel && (
            <>
              <dt className="text-muted-foreground">Numero</dt>
              <dd>{chat.channel.number}</dd>
            </>
          )}
          <dt className="text-muted-foreground">Seleccion</dt>
          <dd className="flex items-center gap-1.5">
            {seleccionado ? (
              <>
                <Check className="size-3.5 text-primary" aria-hidden />
                Seleccionado
              </>
            ) : (
              "Sin seleccionar"
            )}
          </dd>
        </dl>

        <section aria-labelledby="por-que" className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
          <h3 id="por-que" className="text-xs font-medium uppercase tracking-[0.06em] text-subtle">
            {rango ? "Por que aparece" : "Buscado por nombre o numero"}
          </h3>
          {rango ? (
            <p>
              El cliente escribio por ultima vez el{" "}
              <strong className="font-medium">
                {chat.lastInboundAt ? momentoLegible(chat.lastInboundAt) : "(sin fecha)"}
              </strong>
              , dentro del rango buscado ({rango}).
            </p>
          ) : (
            <p>
              {chat.lastInboundAt ? (
                <>
                  El cliente escribio por ultima vez el{" "}
                  <strong className="font-medium">{momentoLegible(chat.lastInboundAt)}</strong>.
                </>
              ) : (
                "El cliente nunca ha escrito en este chat."
              )}{" "}
              Se puede agregar a mano aunque no cumpla las fechas ni las etiquetas de los filtros.
            </p>
          )}
          {coinciden.length > 0 && (
            <p className="flex flex-wrap items-center gap-1.5">
              Tiene {coinciden.length === 1 ? "la etiqueta" : "las etiquetas"}
              {coinciden.map((t) => (
                <Badge key={t.id}>
                  <span style={{ backgroundColor: t.color }} className="size-2 rounded-full" aria-hidden />
                  {t.name}
                </Badge>
              ))}
            </p>
          )}
          {chat.tags.length > coinciden.length && (
            <p className="text-xs text-muted-foreground">
              {coinciden.length > 0 ? "Otras etiquetas" : "Etiquetas"}:{" "}
              {chat.tags
                .filter((t) => !coinciden.some((c) => c.id === t.id))
                .map((t) => t.name)
                .join(", ")}
            </p>
          )}
        </section>

        <section aria-labelledby="ultimos" className="space-y-2">
          <h3 id="ultimos" className="text-xs font-medium uppercase tracking-[0.06em] text-subtle">
            Ultimos mensajes
          </h3>
          {error && <Alert variant="error">{error}</Alert>}
          {!error && mensajes === null && (
            <div className="space-y-2" aria-busy="true" aria-label="Cargando mensajes">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          )}
          {mensajes !== null && mensajes.length === 0 && (
            <p className="text-muted-foreground">Este chat no tiene mensajes guardados.</p>
          )}
          {mensajes !== null && mensajes.length > 0 && (
            <ol className="space-y-2">
              {mensajes.map((m) => (
                <li
                  key={m.id}
                  className={
                    m.internal
                      ? "rounded-lg border border-dashed border-border p-2.5"
                      : m.direction === "INBOUND"
                        ? "rounded-lg bg-secondary p-2.5"
                        : "rounded-lg border border-border p-2.5"
                  }
                >
                  <p className="mb-1 flex flex-wrap justify-between gap-x-3 text-[11px] text-muted-foreground">
                    <span className="font-medium">{autorDe(m)}</span>
                    <time dateTime={m.createdAt}>{momentoLegible(m.createdAt)}</time>
                  </p>
                  <p className="line-clamp-4 whitespace-pre-wrap break-words">{textoDe(m)}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </Drawer>
  );
}

function autorDe(m: Message): string {
  if (m.internal) return "Nota interna";
  if (m.direction === "INBOUND") return "Cliente";
  if (m.authorType === "AI") return "Agente de IA";
  if (m.authorType === "BUSINESS_APP") return "App del negocio";
  return "Equipo";
}

function textoDe(m: Message): string {
  if (m.content && m.content.trim()) return m.content;
  if (m.transcript) return `Nota de voz: ${m.transcript}`;
  return m.attachment ? "Archivo adjunto" : "(sin texto)";
}
