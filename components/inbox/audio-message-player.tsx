"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

import { cn } from "@/lib/utils";

function reloj(segundos: number): string {
  if (!Number.isFinite(segundos) || segundos < 0) return "0:00";
  const total = Math.floor(segundos);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Nota de voz con material “liquid glass”.
 *
 * Capsula translucida (blur + borde especular + brillo superior), boton
 * esferico con highlight, y barras que se llenan como fluido. Sustituye el
 * {@code <audio controls>} nativo, que pintaba un bloque blanco ajeno a la
 * burbuja.
 */
export function AudioMessagePlayer({
  src,
  outgoing,
}: {
  src: string;
  outgoing: boolean;
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [tocando, setTocando] = useState(false);
  const [actual, setActual] = useState(0);
  const [duracion, setDuracion] = useState(0);

  useEffect(() => {
    const el = audio.current;
    if (!el) return;

    const onTime = () => setActual(el.currentTime);
    const onMeta = () => setDuracion(el.duration || 0);
    const onEnd = () => {
      setTocando(false);
      setActual(0);
    };
    const onPlay = () => setTocando(true);
    const onPause = () => setTocando(false);

    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onMeta);
    el.addEventListener("durationchange", onMeta);
    el.addEventListener("ended", onEnd);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("durationchange", onMeta);
      el.removeEventListener("ended", onEnd);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
    };
  }, [src]);

  const progreso = duracion > 0 ? Math.min(1, actual / duracion) : 0;

  async function alternar() {
    const el = audio.current;
    if (!el) return;
    if (el.paused) {
      try {
        await el.play();
      } catch {
        /* autoplay bloqueado o url caducada */
      }
    } else {
      el.pause();
    }
  }

  function buscar(e: React.PointerEvent<HTMLDivElement>) {
    const el = audio.current;
    if (!el || !duracion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    el.currentTime = ratio * duracion;
    setActual(el.currentTime);
  }

  return (
    <div
      className={cn(
        "relative isolate my-0.5 flex w-[min(252px,100%)] items-center gap-2.5 overflow-hidden rounded-full px-1.5 py-1.5",
        // Vidrio: translucido + blur + borde de luz.
        "backdrop-blur-xl backdrop-saturate-150",
        outgoing
          ? "bg-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-1px_0_rgba(44,27,77,0.06),0_1px_2px_rgba(44,27,77,0.06)] ring-1 ring-inset ring-white/50"
          : "bg-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(0,0,0,0.04),0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-inset ring-white/60 dark:bg-white/10 dark:ring-white/15",
      )}
    >
      {/* Reflejo liquido: franja que cruza al reproducir. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent",
          tocando ? "animate-[audio-glass-sheen_2.4s_ease-in-out_infinite]" : "left-0 opacity-40",
        )}
        style={tocando ? undefined : { transform: "translateX(-20%)" }}
      />

      <audio ref={audio} src={src} preload="metadata" className="hidden" />

      <button
        type="button"
        onClick={alternar}
        aria-label={tocando ? "Pausar" : "Reproducir"}
        className={cn(
          "relative z-[1] flex size-9 shrink-0 items-center justify-center rounded-full transition-[transform,box-shadow] active:scale-[0.96]",
          // Orbe de cristal.
          "backdrop-blur-md",
          outgoing
            ? "bg-gradient-to-b from-white/55 to-white/20 text-chat-out-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_2px_8px_rgba(44,27,77,0.12)] ring-1 ring-inset ring-white/60"
            : "bg-gradient-to-b from-white/70 to-white/25 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(0,0,0,0.08)] ring-1 ring-inset ring-white/70 dark:from-white/20 dark:to-white/5 dark:text-foreground dark:ring-white/20",
          tocando && "shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_0_0_3px_rgba(255,255,255,0.2)]",
        )}
      >
        {/* Specular del orbe */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-1.5 top-0.5 h-2 rounded-full bg-gradient-to-b from-white/80 to-transparent opacity-80"
        />
        {tocando ? (
          <Pause className="relative size-[15px]" strokeWidth={1.5} fill="currentColor" aria-hidden />
        ) : (
          <Play
            className="relative size-[15px] translate-x-px"
            strokeWidth={1.5}
            fill="currentColor"
            aria-hidden
          />
        )}
      </button>

      <div className="relative z-[1] min-w-0 flex-1 pr-2">
        <div
          role="slider"
          aria-label="Progreso del audio"
          aria-valuemin={0}
          aria-valuemax={Math.floor(duracion) || 0}
          aria-valuenow={Math.floor(actual)}
          tabIndex={0}
          onPointerDown={buscar}
          className="group relative flex h-7 cursor-pointer items-center"
        >
          <div className="flex h-[18px] w-full items-end gap-[2.5px]">
            {ALTURAS.map((h, i) => {
              const umbral = (i + 0.5) / ALTURAS.length;
              const activo = progreso >= umbral;
              return (
                <span
                  key={i}
                  className={cn(
                    "w-[2.5px] origin-bottom rounded-full transition-[background,box-shadow,height] duration-150",
                    activo
                      ? outgoing
                        ? "bg-chat-out-foreground/75 shadow-[0_0_6px_rgba(44,27,77,0.25)]"
                        : "bg-foreground/65 shadow-[0_0_6px_rgba(0,0,0,0.12)]"
                      : outgoing
                        ? "bg-chat-out-foreground/20"
                        : "bg-foreground/15",
                    tocando && activo && "animate-[audio-bar-pulse_1.1s_ease-in-out_infinite]",
                  )}
                  style={{
                    height: `${h}%`,
                    animationDelay: tocando && activo ? `${(i % 7) * 70}ms` : undefined,
                  }}
                />
              );
            })}
          </div>
        </div>
        <p
          className={cn(
            "mt-0.5 text-[11px] tabular-nums leading-none tracking-wide",
            outgoing ? "text-chat-out-foreground/60" : "text-foreground/50",
          )}
        >
          {tocando || actual > 0 ? reloj(actual) : reloj(duracion)}
        </p>
      </div>
    </div>
  );
}

/** Perfil fijo de barras: se lee como onda sin analizar el audio. */
const ALTURAS = [
  28, 44, 62, 38, 78, 52, 90, 46, 70, 34, 84, 56, 42, 74, 48, 88, 36, 64, 50, 80, 40, 72, 54, 66,
  32, 76, 58, 86, 44, 68,
];
