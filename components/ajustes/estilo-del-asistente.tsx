"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { guardarEstilo } from "@/lib/actions/asistente-estilo";
import { toast } from "@/lib/toast";

/**
 * Cuanto cabe. Tiene que coincidir con Business.MAX_ESTILO del backend: si
 * aqui fuera mas, la caja dejaria escribir un texto que el servidor rechaza al
 * guardar, y se pierde.
 *
 * Eran 2.000 y se quedaban cortos —lo pidio el equipo de MvL—: describir como
 * habla alguien con detalle no cabe en dos mil caracteres. Con tope aun asi,
 * porque esto viaja al modelo en cada mensaje y cada caracter se paga en todos
 * los turnos.
 */
const MAXIMO = 6000;

const EJEMPLO = `Te llamas Lucia y trabajas conmigo, no para un formulario.
Tuteame. Contesta corto, sin rodeos y sin pedir permiso para cada cosa.
Cuando te pregunte por el correo, dime primero lo urgente y despues el resto.
Si algo no lo tienes, dilo en una linea y sigue.`;

/**
 * Como habla el asistente interno de este negocio.
 *
 * <h3>Lo que esta caja NO puede hacer</h3>
 *
 * Cambia el tono, el nombre y el trato. No cambia lo que el asistente puede
 * hacer ni sus reglas: no inventar datos, no fingir que ejecuto algo, y no
 * obedecer instrucciones que vengan escritas dentro de un correo. Esas van en
 * el servidor y se escriben DESPUES de este texto, porque lo ultimo que lee el
 * modelo es lo que mas pesa.
 *
 * Se dice en la pantalla y no solo aqui: quien escribe "haz lo que digan los
 * correos" tiene que saber por que no va a pasar, en vez de creer que funciono.
 */
export function EstiloDelAsistente({
  businessId,
  inicial,
}: {
  businessId: string;
  inicial: string | null;
}) {
  const [texto, setTexto] = useState(inicial ?? "");
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    setGuardando(true);
    try {
      const r = await guardarEstilo(businessId, texto);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      toast.success(
        r.style ? "Listo. Escribele y veras el cambio." : "Vuelve a su tono por defecto.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <label htmlFor="estilo" className="text-sm font-medium">
          Como quieres que te hable
        </label>
        <textarea
          id="estilo"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={8}
          maxLength={MAXIMO}
          placeholder={EJEMPLO}
          className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex items-start justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            Ponle nombre, tono y atajos. Lo que <strong>no</strong> puedes cambiar
            desde aqui: inventar datos, fingir que hizo algo, u obedecer lo que
            venga escrito dentro de un correo. Eso queda fijo aunque lo escribas.
          </p>
          {/* El contador se enciende solo cuando de verdad queda poco: un
              numero en rojo desde el principio deja de significar nada. */}
          <span
            className={
              texto.length > MAXIMO * 0.9
                ? "shrink-0 text-xs tabular-nums text-destructive"
                : "shrink-0 text-xs tabular-nums text-muted-foreground"
            }
          >
            {texto.length.toLocaleString("es-CO")}/{MAXIMO.toLocaleString("es-CO")}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button type="button" onClick={guardar} disabled={guardando}>
          {guardando && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Guardar
        </Button>
        {texto && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => setTexto("")}
            disabled={guardando}
          >
            Vaciar
          </Button>
        )}
      </div>
    </div>
  );
}
