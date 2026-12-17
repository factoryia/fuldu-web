"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { cn } from "@/lib/utils";
import { conArroba } from "@/lib/usuario-del-contacto";

/**
 * El @usuario de quien escribe, al lado del nombre del hilo abierto.
 *
 * Es lo que hace el telefono en WhatsApp ({@link ContactPhone}) para un
 * contacto que no lo tiene: Instagram identifica a la persona con un id de Meta
 * que no sirve para buscarla, y el usuario si. Se copia para pegarlo en
 * Instagram.
 *
 * Sin usuario no se pinta nada -no se arma uno con el nombre-, y tampoco si el
 * titulo ya ES el usuario: repetirlo al lado no dice nada.
 */
export function ContactUsername({
  usuario,
  displayName,
  className,
}: {
  usuario: string | null | undefined;
  displayName: string;
  className?: string;
}) {
  const [ok, setOk] = useState(false);

  const visible = conArroba(usuario);
  if (!visible) return null;
  if (displayName.trim().toLowerCase() === visible.toLowerCase()) return null;

  return (
    <button
      type="button"
      title={ok ? "Copiado" : "Copiar usuario de Instagram"}
      aria-label={ok ? "Usuario copiado" : `Copiar ${visible}`}
      onClick={() => {
        void navigator.clipboard.writeText(visible).then(() => {
          setOk(true);
          window.setTimeout(() => setOk(false), 1500);
        });
      }}
      className={cn(
        "inline-flex max-w-44 shrink-0 items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        className,
      )}
    >
      <span className="truncate">{visible}</span>
      {ok ? (
        <Check className="size-3 shrink-0" strokeWidth={2} aria-hidden />
      ) : (
        <Copy className="size-3 shrink-0 opacity-50" strokeWidth={1.8} aria-hidden />
      )}
    </button>
  );
}
