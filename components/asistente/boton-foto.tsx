"use client";

import { useRef } from "react";
import { Camera } from "lucide-react";

import { cn } from "@/lib/utils";

/** Adjuntar una foto. En el celular ofrece la camara; en el computador, elegir un archivo. */
export function BotonFoto({
  onFoto,
  disabled,
  className,
}: {
  onFoto: (foto: File) => void;
  disabled?: boolean;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        aria-label="Foto para el asistente"
        onChange={(e) => {
          const foto = e.target.files?.[0];
          // Se vacia para poder mandar la misma foto otra vez.
          e.target.value = "";
          if (foto) onFoto(foto);
        }}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => input.current?.click()}
        aria-label="Enviar una foto"
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-35",
          className,
        )}
      >
        <Camera className="size-[18px]" strokeWidth={1.75} aria-hidden />
      </button>
    </>
  );
}
