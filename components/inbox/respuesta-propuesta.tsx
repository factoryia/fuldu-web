"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { TarjetaDePropuesta } from "./tarjeta-de-propuesta";
import { usePropuesta } from "./use-propuesta";

/**
 * Encima de la caja, cuando el cliente escribio de ultimo.
 *
 * Es un boton con nombre y no un icono mas del compositor: lo que ofrece es la
 * respuesta entera, no una herramienta para escribirla. Se redacta al pedirla
 * y no al abrir el chat, porque cada una gasta modelo.
 *
 * `ultimoMensaje` es la hora del ultimo mensaje del chat: si cambia con una
 * propuesta abierta, se avisa sin borrarla, que puede tener correcciones.
 */
export function RespuestaPropuesta({
  conversationId,
  ultimoMensaje,
}: {
  conversationId: string;
  ultimoMensaje: string;
}) {
  const { propuesta, error, estado, redactar, enviar, corregir, descartar } = usePropuesta(conversationId);
  const [contestado, setContestado] = useState<string | null>(null);

  // Ya salio y el chat aun no se refresca: no se ofrece contestar dos veces.
  if (contestado === ultimoMensaje) return null;

  if (propuesta) {
    const vieja = propuesta.hasta !== ultimoMensaje;
    return (
      <TarjetaDePropuesta
        className="mb-3"
        texto={propuesta.texto}
        onTexto={corregir}
        error={error ?? (vieja ? "Llegó un mensaje nuevo. Pide otra propuesta para tenerlo en cuenta." : null)}
        enviando={estado === "enviando"}
        redactando={estado === "redactando"}
        onEnviar={async () => {
          if (await enviar()) setContestado(propuesta.hasta);
        }}
        onOtra={() => void redactar()}
        onDescartar={descartar}
      />
    );
  }

  return (
    <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
      <Button type="button" size="sm" variant="outline" loading={estado === "redactando"} onClick={() => void redactar()}>
        {estado !== "redactando" && <Sparkles aria-hidden />}
        {estado === "redactando" ? "Preparando la respuesta" : "Proponer respuesta"}
      </Button>
      {error && (
        <p role="alert" className="text-[13px] text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
