"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

import {
  desbloquearSonido,
  INBOX_SONIDO,
  ponerSonido,
  sonidoActivo,
} from "@/lib/inbox-sound";
import { FILA_DE_MENU } from "./menu-de-bandeja";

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
      className={FILA_DE_MENU}
    >
      {activo ? (
        <Volume2 className="size-4" strokeWidth={1.7} aria-hidden />
      ) : (
        <VolumeX className="size-4" strokeWidth={1.7} aria-hidden />
      )}
      {activo ? "Silenciar avisos" : "Activar sonido"}
    </button>
  );
}
