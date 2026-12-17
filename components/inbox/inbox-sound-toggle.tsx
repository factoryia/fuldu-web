"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

import {
  desbloquearSonido,
  INBOX_SONIDO,
  ponerSonido,
  sonidoActivo,
} from "@/lib/inbox-sound";
import { cn } from "@/lib/utils";

/**
 * Activa o silencia el aviso sonoro de mensajes nuevos.
 *
 * Va en la cabecera de la bandeja, como el altavoz de WhatsApp Business: a la
 * vista, de un toque, y sin meterse en Ajustes.
 */
export function InboxSoundToggle() {
  const [activo, setActivo] = useState(true);

  useEffect(() => {
    setActivo(sonidoActivo());
    const sync = (e: Event) => {
      const detail = (e as CustomEvent<{ activo?: boolean }>).detail;
      if (typeof detail?.activo === "boolean") setActivo(detail.activo);
      else setActivo(sonidoActivo());
    };
    window.addEventListener(INBOX_SONIDO, sync);
    return () => window.removeEventListener(INBOX_SONIDO, sync);
  }, []);

  function alternar() {
    const siguiente = !activo;
    desbloquearSonido();
    ponerSonido(siguiente);
    setActivo(siguiente);
  }

  return (
    <button
      type="button"
      onClick={alternar}
      title={activo ? "Silenciar avisos de mensajes nuevos" : "Activar sonido de mensajes nuevos"}
      aria-label={activo ? "Silenciar sonido" : "Activar sonido"}
      aria-pressed={activo}
      className={cn(
        "flex size-9 items-center justify-center rounded-lg border border-border transition-colors hover:bg-accent",
        activo
          ? "text-muted-foreground hover:text-foreground"
          : "border-orange-200 bg-orange-50 text-orange-600 hover:bg-orange-100 dark:border-orange-900/50 dark:bg-orange-950/40 dark:text-orange-400",
      )}
    >
      {activo ? (
        <Volume2 className="size-4" strokeWidth={1.7} aria-hidden />
      ) : (
        <VolumeX className="size-4" strokeWidth={1.7} aria-hidden />
      )}
    </button>
  );
}
