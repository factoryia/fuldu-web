"use client";

import * as React from "react";
import { Image as ImageIcon, Paperclip, StickyNote, X } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Las acciones del compositor.
 *
 * Las primeras abren el selector con distinto filtro. No son campos
 * distintos: es UNO solo cuyo `accept` cambia segun lo que se pulse, porque el
 * mensaje lleva como mucho un adjunto y tener tres inputs vivos permitiria
 * elegir tres archivos y mandar solo el ultimo.
 *
 * El microfono de grabar vive aparte (`voice`): aqui no se duplica un icono
 * de audio para "elegir archivo .ogg", que confundia con grabar.
 *
 * La nota privada no es un adjunto sino un MODO: cambia a donde va lo que se
 * escriba. Por eso es un interruptor que se queda encendido y no un boton que
 * dispara algo, y por eso el compositor entero cambia de aspecto al activarlo:
 * lo peor que puede pasar aqui es escribir una nota creyendo que se envia, o al
 * reves.
 */
const FILTROS = [
  { icon: Paperclip, label: "Adjuntar archivo", accept: "" },
  { icon: ImageIcon, label: "Enviar imagen", accept: "image/*" },
];

/** Solo queda una sin backend: las plantillas las estas construyendo tu. */

const BOTON =
  "flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

export function ComposerActions({
  file,
  onPick,
  disabled,
  note,
  onToggleNote,
  templates,
  documents,
  voice,
  extra,
  sinAdjuntos = false,
}: {
  file: File | null;
  onPick: (file: File | null) => void;
  disabled?: boolean;
  note: boolean;
  onToggleNote: (value: boolean) => void;
  /** El selector de plantillas, que necesita datos del servidor. */
  templates?: React.ReactNode;
  /** El selector de documentos del negocio. Va al lado del de plantillas. */
  documents?: React.ReactNode;
  /** El grabador de notas de voz. */
  voice?: React.ReactNode;
  /** Lo que se escribe en la caja sin salir a ningun sitio: plantillas del equipo, IA. */
  extra?: React.ReactNode;
  /** Correo: no hay fotos, audio ni plantillas de WhatsApp. */
  sinAdjuntos?: boolean;
}) {
  const input = React.useRef<HTMLInputElement>(null);

  const abrir = (accept: string) => {
    if (!input.current) return;
    input.current.accept = accept;
    input.current.value = ""; // permite reelegir el mismo archivo
    input.current.click();
  };

  return (
    <div className="flex items-center gap-0.5">
      {!sinAdjuntos &&
        FILTROS.map(({ icon: Icon, label, accept }) => (
        <button
          key={label}
          type="button"
          title={label}
          aria-label={label}
          disabled={disabled || note}
          onClick={() => abrir(accept)}
          className={cn(BOTON, "disabled:opacity-40")}
        >
          <Icon className="size-[17px]" strokeWidth={1.7} aria-hidden />
        </button>
      ))}

      <button
        type="button"
        title={note ? "Volver a responder al cliente" : "Escribir una nota privada"}
        aria-pressed={note}
        disabled={disabled}
        onClick={() => onToggleNote(!note)}
        className={cn(
          BOTON,
          "disabled:opacity-40",
          note && "bg-badge-brand text-badge-brand-foreground hover:bg-badge-brand",
        )}
      >
        <StickyNote className="size-[17px]" strokeWidth={1.7} aria-hidden />
      </button>

      {!sinAdjuntos && templates}
      {!sinAdjuntos && documents}
      {!sinAdjuntos && voice}

      {/* Sin la reja de sinAdjuntos: escribir en la caja tambien sirve en
          correo, que es donde mas se agradece no reescribir lo mismo. */}
      {extra}

      {!sinAdjuntos && (
        <>
          <input
            ref={input}
            type="file"
            name="media"
            className="sr-only"
            onChange={(e) => onPick(e.target.files?.[0] ?? null)}
          />
          {file && (
            <span className="ml-1 flex max-w-[220px] items-center gap-1.5 rounded-lg bg-muted py-1 pl-2.5 pr-1 text-[12px]">
              <span className="truncate text-foreground">{file.name}</span>
              <span className="shrink-0 text-subtle">{Math.ceil(file.size / 1024)} KB</span>
              <button
                type="button"
                aria-label="Quitar el archivo"
                onClick={() => {
                  onPick(null);
                  if (input.current) input.current.value = "";
                }}
                className="flex size-5 shrink-0 items-center justify-center rounded text-subtle transition-colors hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </span>
          )}
        </>
      )}
    </div>
  );
}
