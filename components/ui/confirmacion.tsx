"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { escucharPreguntas, type PreguntaAbierta } from "@/lib/confirmar";

/** El modal de `confirmar()`. Vive en el layout raiz, una sola vez. */
export function Confirmacion() {
  const [pregunta, setPregunta] = useState<PreguntaAbierta | null>(null);

  useEffect(() => escucharPreguntas(setPregunta), []);

  if (!pregunta) return null;

  return (
    <Dialog title={pregunta.titulo} description={pregunta.detalle} onClose={() => pregunta.responder(false)}>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button className="rounded-full" variant="outline" autoFocus={pregunta.peligro} onClick={() => pregunta.responder(false)}>
          {pregunta.cancelar ?? "Cancelar"}
        </Button>
        <Button
          className="rounded-full"
          variant={pregunta.peligro ? "destructive" : "primary"}
          autoFocus={!pregunta.peligro}
          onClick={() => pregunta.responder(true)}
        >
          {pregunta.accion}
        </Button>
      </div>
    </Dialog>
  );
}
