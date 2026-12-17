/**
 * Memoria del hilo del asistente: tipos, compactacion y heuristicas.
 *
 * Compactar evita que el historial que viaja al modelo crezca sin tope,
 * igual que Claude resume el contexto viejo y deja un separador visible.
 */

/**
 * Una imagen que el asistente enseno con su respuesta (la grafica de una
 * simulacion). La URL caduca: la clave sirve para pedir otra, y el servidor
 * la vuelve a comprobar cada vez. No es un permiso.
 */
export type ImagenDelAsistente = {
  clave: string;
  url: string;
  nombre: string | null;
  pie: string | null;
};

export type TurnoMensaje = {
  tipo?: "mensaje";
  deLaPersona: boolean;
  texto: string;
  /** Solo en respuestas del asistente que trajeron imagenes. No viajan al modelo. */
  imagenes?: ImagenDelAsistente[];
};

export type TurnoMarker = {
  tipo: "marker";
  texto: string;
  icono?: "mail" | "search" | "spinner" | "check";
  /** Ruta a logo de marca (Gmail, Drive…) — tiene prioridad sobre icono. */
  logo?: string;
  variante?: "default" | "border" | "separator";
  shimmer?: boolean;
};

export type Turno = TurnoMensaje | TurnoMarker;

/** A partir de cuantos mensajes se compacta el historial que viaja al modelo. */
export const UMBRAL_COMPACTAR = 12;
/** Cuantos mensajes recientes se conservan intactos. */
export const MENSAJES_RECIENTES = 6;

export function esMensaje(t: Turno): t is TurnoMensaje {
  return t.tipo !== "marker";
}

export function mensajesDe(turnos: Turno[]): TurnoMensaje[] {
  return turnos.filter(esMensaje);
}

/** Heuristica: la pregunta pide mirar el buzon. */
export function pideCorreo(pregunta: string): boolean {
  return /\b(correo|correos|email|buzon|inbox|remitente|asunto|gmail|outlook|sin responder|llegaron)\b/i.test(
    pregunta,
  );
}

/**
 * Resume turnos viejos en un bloque corto para el modelo.
 * No llama a la IA: es un recorte local, barato y determinista.
 */
export function resumirTurnos(antiguos: TurnoMensaje[]): string {
  const lineas = antiguos.map((t) => {
    const quien = t.deLaPersona ? "Usuario" : "Asistente";
    const texto = t.texto.replace(/\s+/g, " ").trim();
    const corto = texto.length > 160 ? `${texto.slice(0, 157)}...` : texto;
    return `- ${quien}: ${corto}`;
  });
  return [
    "Resumen del inicio de la conversacion (compactado para ahorrar contexto):",
    ...lineas,
  ].join("\n");
}

/**
 * Si el hilo crecio de mas, deja un resumen + separador + los mensajes recientes.
 */
export function compactarConversacion(turnos: Turno[]): {
  turnos: Turno[];
  compacto: boolean;
  historialParaApi: TurnoMensaje[];
} {
  const mensajes = mensajesDe(turnos);
  if (mensajes.length <= UMBRAL_COMPACTAR) {
    return { turnos, compacto: false, historialParaApi: mensajes };
  }

  const recientes = mensajes.slice(-MENSAJES_RECIENTES);
  const antiguos = mensajes.slice(0, -MENSAJES_RECIENTES);
  const resumen = resumirTurnos(antiguos);

  const turnosCompactos: Turno[] = [
    { tipo: "marker", variante: "separator", texto: "Conversacion compactada" },
    ...recientes,
  ];

  return {
    turnos: turnosCompactos,
    compacto: true,
    // El resumen viaja al modelo pero no se pinta como burbuja.
    historialParaApi: [{ deLaPersona: false, texto: resumen }, ...recientes],
  };
}
