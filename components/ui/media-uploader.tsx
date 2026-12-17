"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Upload, X } from "lucide-react";

import { cn } from "@/lib/utils";

export const TIPOS_DE_FOTO = ["image/jpeg", "image/png", "image/webp"];
export const MAX_FOTO_MB = 10;

/** Por que no sirve esta foto, o null si sirve. */
export function problemaDeLaFoto(file: File): string | null {
  if (!TIPOS_DE_FOTO.includes(file.type)) {
    // La del iPhone llega como HEIC y el servidor la rechaza: mejor decirlo aqui.
    return /heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
      ? "Las fotos HEIC del iPhone no se pueden subir. Guardala como JPG o PNG e intenta de nuevo."
      : "Usa una foto JPG, PNG o WEBP.";
  }
  if (file.size > MAX_FOTO_MB * 1024 * 1024) {
    return `La foto pesa ${(file.size / 1024 / 1024).toFixed(1)} MB. Maximo ${MAX_FOTO_MB} MB.`;
  }
  return null;
}

/**
 * La foto de un producto: se elige con el boton, haciendo clic en el recuadro
 * o arrastrandola.
 *
 * Hasta el 14 de octubre de 2026 el boton "Buscar archivo" no hacia nada: era
 * un <button> dentro del <label>, y el clic se lo quedaba el boton en vez de
 * abrir el selector. Y "arrastralo aqui" no tenia quien recibiera el archivo:
 * el navegador lo abria en otra pestana. ClickUp de Adriana: "no permite
 * cargar la fotografia".
 */
export function MediaUploader({
  name = "image",
  existingUrl,
  className,
}: {
  name?: string;
  existingUrl?: string | null;
  className?: string;
}) {
  const [preview, setPreview] = useState<string | null>(existingUrl ?? null);
  const [nueva, setNueva] = useState(false);
  const [problema, setProblema] = useState<string | null>(null);
  const [encima, setEncima] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function usar(file: File | undefined) {
    if (!file) return;
    const p = problemaDeLaFoto(file);
    if (p) {
      setProblema(p);
      if (input.current) input.current.value = "";
      return;
    }
    setProblema(null);
    // Lo arrastrado no pasa por el input: se le pone a mano para que viaje
    // con el formulario como si se hubiera elegido.
    if (input.current && input.current.files?.[0] !== file && typeof DataTransfer !== "undefined") {
      const dt = new DataTransfer();
      dt.items.add(file);
      input.current.files = dt.files;
    }
    if (nueva && preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
    setNueva(true);
  }

  function quitar() {
    if (input.current) input.current.value = "";
    if (nueva && preview) URL.revokeObjectURL(preview);
    setPreview(existingUrl ?? null);
    setNueva(false);
  }

  return (
    <div className={cn("space-y-3", className)}>
      {preview && (
        <div className="flex items-center gap-3">
          <div className="relative size-20 overflow-hidden rounded-lg border border-border">
            <Image src={preview} alt="" fill unoptimized className="object-cover" />
          </div>
          {nueva && (
            <button
              type="button"
              onClick={quitar}
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden /> Quitar
            </button>
          )}
        </div>
      )}

      <div
        role="button"
        tabIndex={0}
        aria-label="Elegir foto del producto"
        onClick={() => input.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            input.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setEncima(true);
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={(e) => {
          e.preventDefault();
          setEncima(false);
          usar(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors",
          encima ? "border-primary bg-primary/5" : "border-border bg-muted/40 hover:bg-muted",
          problema && "border-destructive",
        )}
      >
        <Upload className="mb-3 size-5 text-muted-foreground" aria-hidden />
        <p className="text-sm font-medium text-foreground">
          {preview ? "Cambiar la foto: elige otra o arrastrala aqui" : "Elige una foto o arrastrala aqui"}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">JPG, PNG o WEBP · maximo {MAX_FOTO_MB} MB</p>
        <span className="mt-4 inline-flex h-8 items-center rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground">
          Buscar archivo
        </span>
      </div>

      <input
        ref={input}
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => usar(e.target.files?.[0])}
      />

      {problema && (
        <p role="alert" className="text-xs text-destructive">
          {problema}
        </p>
      )}
    </div>
  );
}
