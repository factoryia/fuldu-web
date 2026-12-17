"use client";

import * as React from "react";
import { ImagePlus, X } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Logo del negocio, con vista previa.
 *
 * La previa sale de `createObjectURL` sobre el archivo local, no de una subida
 * anticipada: quien cambia de idea tres veces no deja tres archivos huerfanos
 * en el almacen. La subida ocurre al enviar el formulario, en la Server Action.
 *
 * El logo ya guardado viaja en un campo oculto (logoKey): sin el, volver a
 * este paso y darle Continuar sin tocar la imagen la borraba. "Quitar" lo
 * vacia, y entonces si se borra, que es lo que se pidio.
 *
 * El tipo y el peso se revisan al elegir el archivo, no al enviar: enterarse
 * despues de llenar todo de que la imagen pesa 5 MB obliga a empezar el envio
 * otra vez.
 *
 * @param current    URL firmada del logo ya guardado, si vuelve a este paso.
 * @param currentKey su clave en el almacen.
 */
const TIPOS = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

export function LogoPicker({
  current,
  currentKey,
  error,
}: {
  current?: string | null;
  currentKey?: string | null;
  error?: string;
}) {
  const [preview, setPreview] = React.useState<string | null>(current ?? null);
  const [isLocal, setIsLocal] = React.useState(false);
  const [guardada, setGuardada] = React.useState<string | null>(currentKey ?? null);
  const [problema, setProblema] = React.useState<string | null>(null);
  const input = React.useRef<HTMLInputElement>(null);

  // Un objectURL vive hasta que se revoca; sin esto cada cambio de imagen deja
  // el anterior retenido en memoria mientras la pestana siga abierta.
  React.useEffect(() => {
    return () => {
      if (isLocal && preview) URL.revokeObjectURL(preview);
    };
  }, [isLocal, preview]);

  const pick = (file: File | undefined) => {
    if (file && !TIPOS.includes(file.type)) {
      setProblema("Usa PNG, JPG o WEBP. El SVG no se admite por seguridad.");
      if (input.current) input.current.value = "";
      return;
    }
    if (file && file.size > MAX_BYTES) {
      setProblema(`La imagen pesa ${(file.size / 1024 / 1024).toFixed(1)} MB. Maximo 2 MB.`);
      if (input.current) input.current.value = "";
      return;
    }
    setProblema(null);
    if (isLocal && preview) URL.revokeObjectURL(preview);
    if (!file) {
      setPreview(null);
      setIsLocal(false);
      return;
    }
    setPreview(URL.createObjectURL(file));
    setIsLocal(true);
  };

  return (
    <div className="space-y-2">
      <span className="block text-[length:var(--auth-label-size)] font-medium text-auth-title">
        Logo <span className="font-normal text-auth-subtle">(opcional)</span>
      </span>

      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-[var(--auth-r-field)] border",
            preview ? "border-auth-line" : "border-dashed border-auth-line",
          )}
        >
          {preview ? (
            // Es un objectURL o una URL firmada que caduca: next/image no
            // aporta nada aqui y exigiria configurar el dominio del almacen.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="size-full object-contain" />
          ) : (
            <ImagePlus className="size-5 text-auth-placeholder" aria-hidden />
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="h-9 rounded-[var(--auth-r-action)] border border-auth-line px-4 text-xs font-medium text-auth-title transition-colors hover:bg-auth-title/[0.03]"
          >
            {preview ? "Cambiar" : "Subir imagen"}
          </button>

          {preview && (
            <button
              type="button"
              onClick={() => {
                pick(undefined);
                setGuardada(null);
                if (input.current) input.current.value = "";
              }}
              className="inline-flex h-9 items-center gap-1 rounded-[var(--auth-r-action)] px-3 text-xs font-medium text-auth-subtle transition-colors hover:text-auth-title"
            >
              <X className="size-3.5" aria-hidden />
              Quitar
            </button>
          )}
        </div>
      </div>

      <input
        ref={input}
        type="file"
        name="logo"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => pick(e.target.files?.[0])}
        className="sr-only"
      />

      <input type="hidden" name="logoKey" value={guardada ?? ""} />

      {problema || error ? (
        <p className="text-xs text-destructive">{problema ?? error}</p>
      ) : (
        <p className="text-xs text-auth-subtle">PNG, JPG o WEBP. Maximo 2 MB.</p>
      )}
    </div>
  );
}
