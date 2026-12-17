import { Briefcase, Heart, ListTree, Zap } from "lucide-react";

import type { AgentTone } from "@/types";

/**
 * Los cuatro tonos, con su cara visible.
 *
 * El backend guarda solo el enum y monta la instruccion real del prompt; aqui
 * vive lo que ve el negocio. El ejemplo importa mas que la descripcion: leer
 * como sonaria su agente explica el tono mejor que cualquier adjetivo.
 */
export const TONOS: Record<
  AgentTone,
  { label: string; icon: typeof Heart; description: string; example: string }
> = {
  CERCANO: {
    label: "Cercano",
    icon: Heart,
    description: "Calido y natural, tuteando",
    example: "Hola! Claro que si, te lo miro ahora mismo y te cuento.",
  },
  PROFESIONAL: {
    label: "Profesional",
    icon: Briefcase,
    description: "Claro y respetuoso, de usted",
    example: "Buenas tardes. Con gusto reviso su solicitud y le confirmo enseguida.",
  },
  BREVE: {
    label: "Breve",
    icon: Zap,
    description: "Al grano, sin rodeos",
    example: "Si, tenemos. 18.000 la libra.",
  },
  DETALLADO: {
    label: "Detallado",
    icon: ListTree,
    description: "Explica y anticipa dudas",
    example:
      "Si, lo tenemos disponible. Cuesta 18.000 la libra y el envio es gratis desde 50.000. "
      + "Si lo pides antes de las 3 de la tarde, sale hoy mismo.",
  },
};

export const TONOS_LISTA = Object.entries(TONOS).map(([value, meta]) => ({
  value: value as AgentTone,
  ...meta,
}));
