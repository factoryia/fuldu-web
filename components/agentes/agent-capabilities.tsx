"use client";

import {
  BookOpen,
  Briefcase,
  Calendar,
  ClipboardList,
  Copy,
  FileText,
  Hand,
  LineChart,
  MapPin,
  Megaphone,
  NotebookPen,
  ShoppingBag,
  ShoppingCart,
  Truck,
  Wrench,
  MessageCircle,
  MessagesSquare,
  MessageSquare,
  Smartphone,
  Tag,
  Ticket,
  UserRound,
  type LucideIcon,
  PartyPopper,
} from "lucide-react";

import { toast } from "@/lib/toast";
import { guiaParaIaExterna, todoLoQuePuede, type AccionVisible } from "@/lib/agente-acciones";
import type { AgentChannel } from "@/types";

/**
 * Icono de cada capacidad. La clave es el id de {@link todoLoQuePuede}, no el
 * nombre tecnico del backend: aqui tambien entran las del canal (seguimiento,
 * campanas, comentarios).
 */
const ICONO: Record<string, LucideIcon> = {
  conocimiento: BookOpen,
  seguimiento: MessageCircle,
  campanas: Megaphone,
  comentarios: MessageSquare,
  dm: MessagesSquare,
  a_whatsapp: Smartphone,
  pasar_a_una_persona: UserRound,
  etiquetar_conversacion: Tag,
  cliente_cierra_el_tema: Hand,
  agendar_cita: Calendar,
  enviar_documento: FileText,
  registrar_pqrs: ClipboardList,
  consultar_vacantes: Briefcase,
  consultar_eventos: Ticket,
  reservar_mesa: Calendar,
  modificar_reserva: Calendar,
  consultar_decoraciones: PartyPopper,
  simular_crea_patrimonio: LineChart,
  simular_plan_empresa: LineChart,
  simular_plan_colaborador: LineChart,
  buscar_en_la_tienda: ShoppingBag,
  preparar_pedido: ShoppingCart,
  registrar_pedido: ShoppingCart,
  consultar_envio: Truck,
  consultar_sedes: MapPin,
  mostrar_evento: Ticket,
  anotar_dato: NotebookPen,
};

/**
 * Lo que este agente si puede hacer, en lengua de persona.
 *
 * Sin esto, el alta pide un "Comportamiento" en blanco y el dueno escribe
 * "cobra" o "despacha". Las herramientas salen del backend (la seleccion del
 * alta, o las del negocio si no se puede elegir): ninguna se esconde por no
 * tener una copia en el frontend.
 */
export function AgentCapabilities({
  acciones,
  businessName,
  channel = null,
}: {
  acciones: AccionVisible[];
  businessName: string;
  /** El canal elegido en el formulario: cambia lo que hace y la guia que se copia. */
  channel?: AgentChannel | null;
}) {
  const visibles = todoLoQuePuede(acciones, channel);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(guiaParaIaExterna(businessName, acciones, channel));
      toast("Guia copiada. Pegala en ChatGPT o Claude y trae la respuesta.");
    } catch {
      toast("No se pudo copiar. Selecciona el texto a mano.", "error");
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-medium">Lo que este agente si puede hacer</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Si no esta en esta lista, no lo pidas: el manual no puede prometirlo.
        </p>
      </div>

      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
        {visibles.map((a) => {
          const Icono = ICONO[a.id] ?? Wrench;
          return (
            <li key={a.id} className="flex items-start gap-3 px-3.5 py-3">
              <span
                aria-hidden
                className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground"
              >
                <Icono className="size-4" strokeWidth={1.6} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium leading-snug">{a.titulo}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{a.para}</p>
              </div>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={() => void copiar()}
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <Copy className="size-3.5" aria-hidden />
        Copiar guia para ChatGPT o Claude
      </button>
    </div>
  );
}
