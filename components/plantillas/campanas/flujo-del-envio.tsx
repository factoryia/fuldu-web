import { Bot, MessageCircle, Send, UserRound } from "lucide-react";

import { BurbujaDePlantilla } from "@/components/plantillas/campanas/burbuja";

/**
 * Lo que va a pasar con un envio, de punta a punta, antes de confirmarlo
 * (Pachamama, 1 nov 2026: "ver el flujo; y despues del flujo el bot contesta
 * normal, sigue atendiendo hasta que escala o un humano interactua").
 *
 * La plantilla solo abre la conversacion: lo que sigue es el agente de siempre.
 * Cuando el cliente contesta, el chat sale de Archivados y el agente lo atiende
 * como a cualquier otro; sigue hasta que el mismo agente lo pasa a una persona
 * (queda con la etiqueta "Necesita persona") o alguien del equipo lo toma o
 * apaga el agente en ese chat.
 */
export function FlujoDelEnvio({ contactos, texto }: { contactos: number; texto: string | null }) {
  const pasos = [
    {
      icono: Send,
      titulo: `Sale la plantilla a ${contactos} ${contactos === 1 ? "contacto" : "contactos"}`,
      detalle:
        "Uno por uno, a un ritmo moderado y dentro del horario permitido. A quien pidió no recibir mensajes, o a quien ya le escribió otra campaña hace poco, no se le escribe. Así se ve, con un nombre de ejemplo; al revisar verás el texto real:",
      vista: texto,
    },
    {
      icono: MessageCircle,
      titulo: "El cliente responde",
      detalle:
        "Su chat sale de Archivados y vuelve a la bandeja. Si no responde, no se le vuelve a escribir: el envío es único.",
    },
    {
      icono: Bot,
      titulo: "El agente contesta como siempre",
      detalle:
        "Con las instrucciones que tenga el negocio (reservas, decoraciones, preguntas). Sigue atendiendo cada mensaje del cliente, sin que nadie tenga que intervenir.",
    },
    {
      icono: UserRound,
      titulo: "Hasta que pasa a una persona",
      detalle:
        "El agente deja de contestar cuando él mismo pasa el chat al equipo (queda con la etiqueta «Necesita persona») o cuando alguien del equipo toma el chat o apaga el agente.",
    },
  ];

  return (
    <section aria-label="Qué pasa después del envío" className="space-y-3">
      <h3 className="text-sm font-medium">Qué va a pasar</h3>
      <ol className="space-y-0">
        {pasos.map((p, i) => (
          <li key={p.titulo} className="relative flex gap-3 pb-4 last:pb-0">
            {i < pasos.length - 1 && (
              <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-border" aria-hidden />
            )}
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background">
              <p.icono className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-sm font-medium">
                <span className="mr-1.5 tabular-nums text-muted-foreground">{i + 1}.</span>
                {p.titulo}
              </p>
              <p className="text-xs text-muted-foreground">{p.detalle}</p>
              {p.vista && (
                <div className="pt-1">
                  <BurbujaDePlantilla cuerpo={p.vista} />
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
