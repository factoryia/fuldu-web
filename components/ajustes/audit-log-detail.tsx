"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, X } from "lucide-react";

import {
  MODULO_LABEL,
  cambiosLegibles,
  dispositivo,
  etiquetaDeAccion,
  etiquetaDeEntidad,
  esSoporte,
  fechaCompleta,
  nombreDeActor,
  partirResumen,
  tipoDeActor,
} from "@/lib/audit";
import type { AuditEvent } from "@/types";

/**
 * El detalle de un evento.
 *
 * Panel lateral y no un modal, igual que el detalle de correos enviados: se
 * abre desde una tabla y quien lo mira quiere seguir viendo la lista detras.
 *
 * Aqui SI aparecen los datos tecnicos -la IP, el User-Agent crudo, el
 * identificador del recurso-, porque quien abre el detalle vino justamente a
 * eso. En la lista no aparecen a proposito: alli el lenguaje es de personas.
 *
 * No hay ningun boton que cambie nada. La bitacora no se edita ni se borra, y
 * eso incluye no ofrecerlo.
 */
export function AuditLogDetail({
  evento,
  onClose,
}: {
  evento: AuditEvent;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const alTeclado = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", alTeclado);
    panel.current?.focus();
    return () => document.removeEventListener("keydown", alTeclado);
  }, [onClose]);

  const cambios = cambiosLegibles(evento.summary);
  const resumen = partirResumen(evento.summary);
  const equipo = dispositivo(evento.userAgent);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Cerrar el detalle"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
      />

      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detalle-evento-titulo"
        tabIndex={-1}
        className="relative flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-xl outline-none"
      >
        <header className="flex items-start gap-3 border-b border-border p-4 sm:p-5">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] uppercase tracking-[0.06em] text-subtle">
              {MODULO_LABEL[evento.module]}
            </p>
            <h2
              id="detalle-evento-titulo"
              className="mt-1 break-words text-sm font-medium leading-snug"
            >
              {etiquetaDeAccion(evento.action)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          <Dato etiqueta="Quien">
            <p className="text-[13px] font-medium">{nombreDeActor(evento)}</p>
            {evento.actorEmail && (
              <p className="break-all font-mono text-[12px] text-muted-foreground">
                {evento.actorEmail}
              </p>
            )}
            <p className="mt-1 text-[12px] text-subtle">{tipoDeActor(evento)}</p>
            {esSoporte(evento) && (
              <p className="mt-1.5 rounded-lg bg-amber-500/10 px-2 py-1.5 text-[12px] text-amber-700">
                Alguien del equipo de Mezzi entro a tu negocio para dar soporte.
              </p>
            )}
          </Dato>

          <Dato etiqueta="Cuando">
            <p className="text-[13px]">{fechaCompleta(evento.occurredAt)}</p>
            <p className="text-[12px] text-subtle">Hora de tu dispositivo</p>
          </Dato>

          <Dato etiqueta="Sobre que">
            <p className="text-[13px]">
              {etiquetaDeEntidad(evento.entityType)}
              {resumen.prefijo ? `: ${resumen.prefijo}` : ""}
            </p>
            <p className="break-all font-mono text-[11px] text-subtle">{evento.entityId}</p>
          </Dato>

          {cambios.length > 0 && (
            <Dato etiqueta="Que cambio">
              <ul className="space-y-2">
                {cambios.map((c) => (
                  <li key={c.campo} className="rounded-lg border border-border p-2.5">
                    <p className="text-[11px] uppercase tracking-[0.06em] text-subtle">
                      {c.campo}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px]">
                      <span className="text-muted-foreground line-through decoration-1">
                        {c.antes}
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 text-subtle" aria-hidden />
                      <span className="font-medium">{c.despues}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </Dato>
          )}

          <Dato etiqueta="Desde donde">
            {evento.ip ? (
              <p className="font-mono text-[13px]">{evento.ip}</p>
            ) : (
              <p className="text-[13px] text-subtle">
                Sin direccion: no vino de una peticion del navegador
              </p>
            )}
            {equipo && <p className="mt-1 text-[13px]">{equipo}</p>}
            {evento.userAgent && (
              <p className="mt-1 break-all font-mono text-[11px] text-subtle">
                {evento.userAgent}
              </p>
            )}
          </Dato>
        </div>

        <footer className="border-t border-border p-4 text-[12px] leading-relaxed text-muted-foreground sm:p-5">
          Los eventos del registro no se pueden editar ni borrar, ni desde aqui ni desde
          ninguna otra parte de Mezzi. Es lo que hace que sirvan como prueba.
        </footer>
      </div>
    </div>
  );
}

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.06em] text-subtle">{etiqueta}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}
