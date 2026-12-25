"use client";

import { useState } from "react";
import { Pencil, RotateCcw, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * La respuesta que propone la IA, con lo que se puede hacer con ella.
 *
 * La misma en Inicio y en la Bandeja: aprobar se hace igual en los dos sitios.
 * Aqui no se envia ni se redacta nada; solo se decide.
 */
export function TarjetaDePropuesta({
  texto,
  onTexto,
  error,
  enviando,
  redactando,
  onEnviar,
  onOtra,
  onDescartar,
  className,
}: {
  texto: string;
  onTexto: (texto: string) => void;
  error?: string | null;
  enviando: boolean;
  redactando: boolean;
  onEnviar: () => void;
  onOtra: () => void;
  onDescartar: () => void;
  className?: string;
}) {
  const [editando, setEditando] = useState(false);
  const ocupado = enviando || redactando;

  return (
    <section
      aria-label="Respuesta propuesta"
      className={cn("rounded-2xl border border-primary/35 bg-primary/5 px-4 py-3.5", className)}
    >
      <p className="text-[13px] font-semibold">Respuesta propuesta</p>
      {editando ? (
        <textarea
          autoFocus
          aria-label="Editar la respuesta"
          value={texto}
          disabled={ocupado}
          onChange={(e) => onTexto(e.target.value)}
          rows={4}
          className="mt-2 w-full resize-y rounded-xl border border-border bg-card px-3 py-2 text-[15px] leading-relaxed outline-none focus-visible:border-primary-solid"
        />
      ) : (
        <p className="mt-1.5 max-h-60 overflow-y-auto whitespace-pre-wrap break-words text-[15px] leading-relaxed">{texto}</p>
      )}
      <p className="mt-1.5 text-[12px] text-muted-foreground">
        La escribió la IA a partir de este chat. No sale hasta que la envíes.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-[13px] font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" loading={enviando} disabled={ocupado || !texto.trim()} onClick={onEnviar}>
          {!enviando && <Send aria-hidden />}
          Enviar respuesta
        </Button>
        {!editando && (
          <Button type="button" size="sm" variant="outline" disabled={ocupado} onClick={() => setEditando(true)}>
            <Pencil aria-hidden />
            Editar
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          loading={redactando}
          disabled={ocupado}
          onClick={() => {
            setEditando(false);
            onOtra();
          }}
        >
          {!redactando && <RotateCcw aria-hidden />}
          Proponer otra
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={ocupado} onClick={onDescartar}>
          Descartar
        </Button>
      </div>
    </section>
  );
}
