"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Un telefono de WhatsApp, no un id opaco.
 *
 * Meta manda el wa_id sin `+` (57300...). Chatwoot mandaba "2". Instagram
 * manda ids de 16+ digitos. Lo que cabe en E.164 y son solo digitos es un
 * numero que se puede llamar; el resto no se pinta.
 */
export function pareceTelefono(ref: string) {
  const limpio = ref.trim().replace(/[\s\-().]/g, "");
  if (!/^\+?\d+$/.test(limpio)) return false;
  const digitos = limpio.replace(/\D/g, "");
  return digitos.length >= 8 && digitos.length <= 15;
}

function soloDigitos(ref: string) {
  return ref.replace(/\D/g, "");
}

function e164(ref: string) {
  const d = soloDigitos(ref);
  if (/^3\d{9}$/.test(d)) return `+57${d}`;
  return d ? `+${d}` : ref;
}

/** E.164 para copiar o pegar en WhatsApp. */
export function telefonoParaCopiar(ref: string) {
  return e164(ref);
}

/**
 * Como se lee el numero del contacto.
 *
 * Los moviles colombianos se parten en bloques; el resto se deja con `+` y
 * todos los digitos. No se inventa un formato para paises que no reconocemos.
 */
export function telefonoVisible(ref: string) {
  const d = soloDigitos(e164(ref));
  const m = /^57(\d{3})(\d{3})(\d{4})$/.exec(d);
  if (m) return `+57 ${m[1]} ${m[2]} ${m[3]}`;
  return `+${d}`;
}

/**
 * El numero de quien escribe, al lado del nombre del hilo abierto.
 *
 * Si el titulo ya ES el telefono no se duplica. Si el ref no parece un
 * numero (correo, Instagram, un id interno) no se pinta nada.
 */
export function ContactPhone({
  contactRef,
  displayName,
  className,
}: {
  contactRef: string;
  displayName: string;
  className?: string;
}) {
  const [ok, setOk] = useState(false);

  if (!pareceTelefono(contactRef)) return null;
  if (soloDigitos(e164(displayName)) === soloDigitos(e164(contactRef))) return null;

  const visible = telefonoVisible(contactRef);
  const copiable = telefonoParaCopiar(contactRef);

  return (
    <button
      type="button"
      title={ok ? "Copiado" : "Copiar numero"}
      aria-label={ok ? "Numero copiado" : `Copiar ${visible}`}
      onClick={() => {
        void navigator.clipboard.writeText(copiable).then(() => {
          setOk(true);
          window.setTimeout(() => setOk(false), 1500);
        });
      }}
      className={cn(
        "inline-flex max-w-44 shrink-0 items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-[13px] tabular-nums text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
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
