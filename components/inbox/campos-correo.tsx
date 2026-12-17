"use client";

import { useState } from "react";
import { X } from "lucide-react";

/**
 * Los campos de una respuesta por correo: De, Para, Cc y Asunto.
 *
 * <h3>"De" no se elige</h3>
 *
 * Antes se listaban todos los buzones del negocio y salia marcado el primero.
 * Con dos buzones, contestar un hilo del segundo mandaba el remitente del
 * primero, y el servidor lo rechazaba: una respuesta sale por el buzon por el
 * que entro el hilo, y por ningun otro. Aqui el remitente es el del hilo y se
 * muestra fijo; el id viaja oculto para que el servidor compruebe que es el
 * suyo. Para escribir desde otro buzon esta el correo nuevo, que abre otro
 * hilo.
 *
 * @param remitente el buzon del hilo, o null si el hilo no tiene canal: en
 *                  ese caso no se pinta nada y el servidor no dejara salir el
 *                  correo, que es lo correcto.
 */
export function CamposCorreo({
  para,
  asunto,
  remitente,
  onCerrar,
}: {
  para: string;
  asunto: string | null;
  remitente: { id: string; email: string } | null;
  onCerrar: () => void;
}) {
  return (
    <div className="space-y-1.5 border-b border-border px-1 pb-2 pt-2 text-[13px]">
      <div className="flex items-start justify-between gap-2">
        {remitente ? (
          <p className="flex min-w-0 flex-1 items-baseline gap-2">
            <span className="w-12 shrink-0 text-muted-foreground">De</span>
            <span className="truncate text-foreground" data-testid="remitente">
              {remitente.email}
            </span>
            <input type="hidden" name="fromChannelId" value={remitente.id} />
          </p>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar"
          className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      </div>
      <Destinatarios name="to" label="Para" iniciales={para ? [para] : []} />
      <Destinatarios name="cc" label="Cc" iniciales={[]} />
      <p className="flex items-baseline gap-2">
        <label htmlFor="subject" className="w-12 shrink-0 text-muted-foreground">
          Asunto
        </label>
        <input
          id="subject"
          name="subject"
          type="text"
          defaultValue={asunto ?? ""}
          className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-subtle"
        />
      </p>
    </div>
  );
}

function Destinatarios({
  name,
  label,
  iniciales,
}: {
  name: string;
  label: string;
  iniciales: string[];
}) {
  const [items, setItems] = useState(iniciales);
  const [texto, setTexto] = useState("");

  function agregar(crudo: string) {
    const siguientes = [...items];
    for (const parte of crudo.split(/[,;]+/)) {
      const v = parte.trim();
      if (!v.includes("@")) continue;
      if (siguientes.some((e) => e.toLowerCase() === v.toLowerCase())) continue;
      siguientes.push(v);
    }
    setItems(siguientes);
    setTexto("");
  }

  return (
    <div className="flex items-start gap-2">
      <span className="w-12 shrink-0 pt-1 text-muted-foreground">{label}</span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
        {items.map((e) => (
          <span
            key={e}
            className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[12px] text-foreground"
          >
            {e}
            <button
              type="button"
              onClick={() => setItems(items.filter((x) => x !== e))}
              aria-label={`Quitar ${e}`}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-3" aria-hidden />
            </button>
          </span>
        ))}
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              agregar(texto);
            }
            if (e.key === "Backspace" && !texto && items.length) {
              setItems(items.slice(0, -1));
            }
          }}
          onBlur={() => {
            if (texto.trim()) agregar(texto);
          }}
          className="min-w-24 flex-1 bg-transparent py-0.5 text-foreground outline-none placeholder:text-subtle"
          placeholder={items.length === 0 ? "correo@..." : ""}
        />
      </div>
      <input
        type="hidden"
        name={name}
        value={[...items, ...(texto.includes("@") ? [texto.trim()] : [])].join(", ")}
      />
    </div>
  );
}
