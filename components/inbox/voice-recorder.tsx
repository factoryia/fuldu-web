"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Pause, Send, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

const FORMATOS = ["audio/mp4", "audio/ogg;codecs=opus", "audio/ogg"] as const;
const MAXIMO_SEGUNDOS = 180;

function formatoUsable(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  return FORMATOS.find((f) => MediaRecorder.isTypeSupported(f)) ?? null;
}

function reloj(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function useVoiceRecording(onRecorded: (file: File) => void) {
  const [grabando, setGrabando] = useState(false);
  const [segundos, setSegundos] = useState(0);
  const [soportado, setSoportado] = useState(true);

  const recorder = useRef<MediaRecorder | null>(null);
  const trozos = useRef<Blob[]>([]);
  const stream = useRef<MediaStream | null>(null);
  const cancelado = useRef(false);

  useEffect(() => setSoportado(formatoUsable() !== null), []);

  useEffect(() => {
    if (!grabando) return;
    const t = setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [grabando]);

  const detener = useCallback(() => {
    recorder.current?.stop();
    recorder.current = null;
    setGrabando(false);
  }, []);

  useEffect(() => {
    if (!grabando) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      cancelado.current = true;
      detener();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [grabando, detener]);

  useEffect(() => {
    if (grabando && segundos >= MAXIMO_SEGUNDOS) detener();
  }, [segundos, grabando, detener]);

  useEffect(() => {
    return () => stream.current?.getTracks().forEach((t) => t.stop());
  }, []);

  const empezar = useCallback(async () => {
    const formato = formatoUsable();
    if (!formato) return;

    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setSoportado(false);
      return;
    }

    trozos.current = [];
    cancelado.current = false;

    const rec = new MediaRecorder(stream.current, { mimeType: formato });
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) trozos.current.push(e.data);
    };
    rec.onstop = () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;

      if (cancelado.current || trozos.current.length === 0) return;

      const blob = new Blob(trozos.current, { type: formato });
      const extension = formato.startsWith("audio/mp4") ? "m4a" : "ogg";
      onRecorded(new File([blob], `nota-de-voz.${extension}`, { type: formato }));
    };

    recorder.current = rec;
    rec.start();
    setSegundos(0);
    setGrabando(true);
  }, [onRecorded]);

  const cancelar = useCallback(() => {
    cancelado.current = true;
    detener();
  }, [detener]);

  const terminar = useCallback(() => {
    cancelado.current = false;
    detener();
  }, [detener]);

  return { grabando, segundos, soportado, empezar, cancelar, terminar };
}

function Waveform({ activo }: { activo: boolean }) {
  return (
    <div className="flex h-8 flex-1 items-center justify-center gap-[3px] px-1" aria-hidden>
      {Array.from({ length: 24 }).map((_, i) => (
        <span
          key={i}
          className={cn("w-[3px] rounded-full bg-foreground/60", activo && "animate-pulse")}
          style={{
            height: activo ? `${10 + ((i * 5) % 16)}px` : "5px",
            animationDelay: activo ? `${(i % 4) * 100}ms` : undefined,
          }}
        />
      ))}
    </div>
  );
}

/** Barra ancha de grabacion, dentro del compositor (no flota sobre mensajes). */
export function VoiceRecordingBar({
  segundos,
  onCancel,
  onFinish,
}: {
  segundos: number;
  onCancel: () => void;
  onFinish: () => void;
}) {
  return (
    <div className="flex w-full items-center gap-2 py-2">
      <button
        type="button"
        onClick={onCancel}
        aria-label="Descartar la grabacion"
        className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted"
      >
        <Trash2 className="size-5" strokeWidth={1.7} aria-hidden />
      </button>

      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-muted px-3 py-2.5">
        <span className="size-2 shrink-0 animate-pulse rounded-full bg-destructive" aria-hidden />
        <span className="shrink-0 font-mono text-sm font-medium tabular-nums">{reloj(segundos)}</span>
        <Waveform activo />
      </div>

      <button
        type="button"
        onClick={onFinish}
        aria-label="Terminar grabacion"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-destructive text-white shadow-sm hover:opacity-90"
      >
        <Pause className="size-5 fill-current" strokeWidth={0} aria-hidden />
      </button>

      <button
        type="button"
        onClick={onFinish}
        aria-label="Listo para enviar"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background shadow-sm hover:opacity-90"
      >
        <Send className="size-4" strokeWidth={1.7} aria-hidden />
      </button>
    </div>
  );
}

export function VoiceMicButton({
  onClick,
  disabled,
  soportado,
}: {
  onClick: () => void;
  disabled?: boolean;
  soportado: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || !soportado}
      title={
        soportado
          ? "Grabar una nota de voz"
          : "Tu navegador no puede grabar en un formato que acepte WhatsApp"
      }
      aria-label="Grabar una nota de voz"
      className={cn(
        "flex size-8 items-center justify-center rounded-lg text-muted-foreground",
        "transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40",
      )}
    >
      <Mic className="size-[17px]" strokeWidth={1.7} aria-hidden />
    </button>
  );
}

/** Compat: wrapper simple para quien no use el hook. */
export function VoiceRecorder({
  onRecorded,
  disabled,
}: {
  onRecorded: (file: File) => void;
  onRecordingChange?: (active: boolean) => void;
  disabled?: boolean;
}) {
  const voz = useVoiceRecording(onRecorded);
  if (voz.grabando) {
    return (
      <VoiceRecordingBar segundos={voz.segundos} onCancel={voz.cancelar} onFinish={voz.terminar} />
    );
  }
  return (
    <VoiceMicButton onClick={voz.empezar} disabled={disabled} soportado={voz.soportado} />
  );
}
