"use client";

import { useTransition } from "react";
import { Sparkles } from "lucide-react";

import { sugerirRespuestaAction } from "@/lib/actions/inbox";
import { toast } from "@/lib/toast";

/**
 * Propone la proxima respuesta y la deja en la caja.
 *
 * <b>No envia nada.</b> El texto queda escrito para que el asesor lo lea, lo
 * corrija y decida: es una ayuda para escribir, no el agente. Por eso esta
 * aqui, al lado de los adjuntos, y no como un interruptor del chat.
 *
 * Lo que ya estuviera escrito no se pisa: se avisa en vez de borrarlo, porque
 * perder tres lineas ya escritas por pulsar un boton es la clase de cosa que
 * hace que nadie vuelva a pulsarlo.
 */
export function SugerirRespuesta({
  conversationId,
  disabled,
  hayTexto,
  onSugerencia,
}: {
  conversationId: string;
  disabled?: boolean;
  hayTexto: () => boolean;
  onSugerencia: (texto: string) => void;
}) {
  const [pending, startTransition] = useTransition();

  function sugerir() {
    if (hayTexto()) {
      toast.info("Borra lo que escribiste si quieres que la IA proponga otra respuesta.");
      return;
    }
    startTransition(async () => {
      const r = await sugerirRespuestaAction(conversationId);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      if (!r.sugerencia) return;
      onSugerencia(r.sugerencia);
    });
  }

  return (
    <button
      type="button"
      onClick={sugerir}
      disabled={disabled || pending}
      title="Que la IA proponga una respuesta. No la envia: queda escrita para que la revises."
      aria-label="Sugerir una respuesta con IA"
      className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
    >
      <Sparkles className={`size-4 ${pending ? "animate-pulse" : ""}`} aria-hidden />
    </button>
  );
}
