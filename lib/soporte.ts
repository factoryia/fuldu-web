import type { SupportAppointmentStatus, SupportRequestStatus } from "@/types";

/**
 * Como se cuenta el estado de una solicitud de soporte.
 *
 * Vive aparte de los componentes por lo mismo que components/pqrs/estado.ts:
 * el mismo estado sale en la lista, en la insignia y en el texto de ayuda, y
 * con la traduccion repartida acabarian llamandose de tres formas distintas a
 * la misma cosa.
 *
 * El backend nunca manda texto para el usuario: manda la constante. La frase se
 * arma aqui.
 */

export type BadgeTone = "neutral" | "success" | "warning" | "danger";

/** El nombre corto, para la insignia de la fila. */
export const SOPORTE_ESTADO_LABEL: Record<SupportRequestStatus, string> = {
  SOLICITADA: "En cola",
  AGENDADA: "Agendada",
  EN_CURSO: "En curso",
  FINALIZADA: "Finalizada",
  CANCELADA: "Cancelada",
  RECHAZADA: "Rechazada",
};

/**
 * Que significa cada estado, en una linea.
 *
 * Es lo que evita la pregunta "y ahora que hago yo": cada estado dice si le
 * toca esperar, estar disponible, o nada.
 */
export const SOPORTE_ESTADO_AYUDA: Record<SupportRequestStatus, string> = {
  SOLICITADA: "La recibimos. Te avisaremos con la fecha del mantenimiento.",
  AGENDADA: "Ya tiene fecha. Alguien de soporte entrara ese dia.",
  EN_CURSO: "Soporte esta trabajando en esto ahora mismo.",
  FINALIZADA: "El mantenimiento se hizo.",
  CANCELADA: "Se retiro antes de terminar.",
  RECHAZADA: "No se va a atender por esta via.",
};

/**
 * Lo mismo, para quien atiende.
 *
 * Son dos textos y no uno con el mismo significado: al cliente se le dice que
 * espere, y a soporte que le toca. Reutilizar el del cliente en el panel de
 * plataforma ponia a soporte leyendo "te avisaremos con la fecha" sobre una
 * solicitud a la que la fecha se la pone el.
 */
export const SOPORTE_ESTADO_AYUDA_PLATAFORMA: Record<SupportRequestStatus, string> = {
  SOLICITADA: "Esta en la cola. Ponle fecha para que el negocio sepa cuando.",
  AGENDADA: "Ya tiene fecha, y el negocio la ve en su panel.",
  EN_CURSO: "Alguien de soporte esta trabajando en esto ahora mismo.",
  FINALIZADA: "El mantenimiento se hizo y tiene resultado escrito.",
  CANCELADA: "Se retiro antes de terminar.",
  RECHAZADA: "Se decidio no atenderla por esta via.",
};

/**
 * El color de la insignia.
 *
 * "En cola" va en neutro y no en rojo, al reves que una PQRS recien llegada:
 * alli el rojo le dice al negocio que tiene algo sin mirar, y aqui esperar es
 * lo normal —pintarlo como una alarma haria que el cliente creyera que algo
 * salio mal por el solo hecho de haber pedido.
 */
export const SOPORTE_ESTADO_TONO: Record<SupportRequestStatus, BadgeTone> = {
  SOLICITADA: "neutral",
  AGENDADA: "warning",
  EN_CURSO: "warning",
  FINALIZADA: "success",
  CANCELADA: "neutral",
  RECHAZADA: "danger",
};

/**
 * Fecha legible en la zona del negocio: "5 de septiembre de 2026, 10:00 a. m.".
 *
 * Se fija la zona a proposito. Sin ella el servidor formatea en la suya —UTC en
 * cualquier despliegue— y el texto que lee el cliente sale corrido cinco horas.
 * Solo se usa desde componentes de servidor, que se pintan una vez y no
 * hidratan, asi que aqui si se puede usar Intl sin el problema de diffs que
 * obligo a components/pqrs/estado.ts a escribir el suyo a mano.
 */
export function fechaLarga(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** Solo el dia: "5 de septiembre de 2026". */
export function soloElDia(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}

// ------------------------------------------------------------------ citas

/** El nombre corto del estado de una cita. */
export const CITA_ESTADO_LABEL: Record<SupportAppointmentStatus, string> = {
  AGENDADA: "Agendada",
  EN_CURSO: "En curso",
  FINALIZADA: "Finalizada",
  CANCELADA: "Cancelada",
};

export const CITA_ESTADO_TONO: Record<SupportAppointmentStatus, BadgeTone> = {
  AGENDADA: "warning",
  EN_CURSO: "warning",
  FINALIZADA: "success",
  CANCELADA: "neutral",
};

/**
 * "90 minutos" se lee peor que "1 h 30 min" cuando pasa de la hora.
 *
 * Se arma a mano y no con un formateador de duraciones: es una linea, y las
 * unidades relativas de Intl dan "1,5 horas", que nadie escribe asi.
 */
export function duracionLegible(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;

  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}

/**
 * Cuanto lleva esperando, en dias completos.
 *
 * Es la cifra que decide a quien se atiende primero, asi que se calcula sobre
 * el dia y no sobre las horas: "3 dias" es lo que se compara de un vistazo en
 * una tabla, y "71 horas" obliga a dividir mentalmente.
 */
export function diasEsperando(iso: string): number {
  const dia = 24 * 60 * 60 * 1000;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / dia));
}
