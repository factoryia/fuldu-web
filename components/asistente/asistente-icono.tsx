"use client";

import { useState } from "react";
import { Folder } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const EMOJIS = ["📁", "📬", "📧", "💼", "⭐", "🔥", "💡", "🏠", "📊", "🎯", "💬", "🛠️", "📌", "🚀", "🧠", "❤️"];

export function esUrlIcono(valor: string) {
  return /^(https?:\/\/|data:image\/|\/)/i.test(valor.trim());
}

/**
 * Icono de un chat: emoji, imagen/SVG por URL, o la carpeta por defecto.
 */
export function IconoDeChat({
  icono,
  className,
}: {
  icono?: string;
  className?: string;
}) {
  const valor = icono?.trim();
  if (!valor) {
    return <Folder className={cn("size-[18px] shrink-0 text-muted-foreground", className)} strokeWidth={1.75} aria-hidden />;
  }
  if (esUrlIcono(valor)) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img src={valor} alt="" width={18} height={18} className={cn("size-[18px] shrink-0 object-contain", className)} />
    );
  }
  return (
    <span className={cn("flex size-[18px] shrink-0 items-center justify-center text-[15px] leading-none", className)} aria-hidden>
      {valor}
    </span>
  );
}

export function IconoChatDialog({
  inicial,
  onClose,
  onGuardar,
}: {
  inicial?: string;
  onClose: () => void;
  onGuardar: (icono: string | undefined) => void;
}) {
  const [url, setUrl] = useState(
    inicial && esUrlIcono(inicial) && !inicial.startsWith("data:") ? inicial : "",
  );
  const [error, setError] = useState<string | null>(null);

  function elegirEmoji(e: string) {
    onGuardar(e);
    onClose();
  }

  function guardarUrl(e: React.FormEvent) {
    e.preventDefault();
    const limpio = url.trim();
    if (!limpio) {
      onClose();
      return;
    }
    if (esUrlIcono(limpio) && !/^javascript:/i.test(limpio)) {
      onGuardar(limpio);
      onClose();
      return;
    }
    if (limpio.length <= 16 && !/https?:|javascript:/i.test(limpio)) {
      onGuardar(limpio);
      onClose();
      return;
    }
    setError("Pega un enlace http, una imagen o un SVG.");
  }

  return (
    <Dialog
      title="Icono del chat"
      description="Un emoji, o el enlace de una imagen o un SVG."
      onClose={onClose}
    >
      <div className="grid grid-cols-8 gap-1">
        {EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => elegirEmoji(e)}
            className="flex size-9 items-center justify-center rounded-lg text-lg transition-colors hover:bg-accent"
            aria-label={`Usar ${e}`}
          >
            {e}
          </button>
        ))}
      </div>
      <form onSubmit={guardarUrl} className="mt-4 space-y-3">
        <Field label="Enlace de imagen o SVG" htmlFor="icono-url" error={error ?? undefined}>
          <Input
            id="icono-url"
            value={url}
            onChange={(ev) => setUrl(ev.target.value)}
            placeholder="https://…"
          />
        </Field>
        <Field label="O sube un archivo" htmlFor="icono-archivo">
          <Input
            id="icono-archivo"
            type="file"
            accept="image/*,.svg,image/svg+xml"
            className="h-auto py-1.5 text-xs file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-2.5 file:py-1 file:text-xs file:font-medium"
            onChange={(ev) => {
              const file = ev.target.files?.[0];
              if (!file) return;
              if (file.size > 250_000) {
                setError("La imagen es muy pesada (máximo 250 KB).");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                const data = typeof reader.result === "string" ? reader.result : "";
                if (!esUrlIcono(data)) {
                  setError("Ese archivo no se puede usar como icono.");
                  return;
                }
                onGuardar(data);
                onClose();
              };
              reader.readAsDataURL(file);
            }}
          />
        </Field>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {inicial ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onGuardar(undefined);
                onClose();
              }}
            >
              Quitar
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
          )}
          <Button type="submit">Guardar</Button>
        </div>
      </form>
    </Dialog>
  );
}
