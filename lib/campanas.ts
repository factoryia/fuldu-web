import type {
  Campaign,
  CampaignRecipientStatus,
  CampaignSchedule,
  CampaignSituation,
  CampaignStatus,
  CampaignVariable,
  Weekday,
} from "@/types";

/**
 * Las campanas de plantillas en palabras de la pantalla, y sus reglas puras.
 *
 * El backend manda estados y motivos como codigos; la frase se arma aqui, en un
 * solo sitio. Si falta una entrada se ensena el codigo en crudo: mejor eso que
 * inventarle un significado. Sin "use client": tambien se usa en el servidor.
 */

export const DIAS: { id: Weekday; nombre: string }[] = [
  { id: "MONDAY", nombre: "Lunes" },
  { id: "TUESDAY", nombre: "Martes" },
  { id: "WEDNESDAY", nombre: "Miercoles" },
  { id: "THURSDAY", nombre: "Jueves" },
  { id: "FRIDAY", nombre: "Viernes" },
  { id: "SATURDAY", nombre: "Sabado" },
  { id: "SUNDAY", nombre: "Domingo" },
];

export const ESTADO_DE_CAMPANA: Record<CampaignStatus, string> = {
  SCHEDULED: "Programada",
  RUNNING: "En marcha",
  PAUSED: "Pausada",
  COMPLETED: "Terminada",
  CANCELLED: "Cancelada",
};

export const SITUACION: Record<CampaignSituation, string> = {
  PROGRAMADA: "Programada",
  ESPERANDO_HORARIO: "Esperando el horario",
  ENVIANDO: "Enviando",
  FRENADA_POR_META: "Meta pidio esperar",
  ENVIOS_APAGADOS: "Envios apagados",
  PAUSADA: "Pausada",
  TERMINADA: "Terminada",
  CANCELADA: "Cancelada",
};

// "ACCEPTED" es que la API de Meta recibio el mensaje, no que le llego al
// cliente: eso lo dice despues el estado en Meta. La frase no promete mas.
export const ESTADO_DE_DESTINATARIO: Record<CampaignRecipientStatus, string> = {
  PENDING: "En cola",
  CLAIMED: "Preparando",
  SENDING: "Enviando",
  ACCEPTED: "Enviado a Meta",
  REJECTED: "Meta lo rechazo",
  AMBIGUOUS: "Resultado desconocido (no se reenvia)",
  SKIPPED: "No se envio",
};

/** Lo que Meta conto despues por su webhook: los mismos textos que el historial de la automatizacion. */
export { ESTADO_EN_META } from "@/lib/automatizacion";

/** Por que un destinatario no recibio (o no recibira) el mensaje. */
export const MOTIVO: Record<string, string> = {
  CANAL_DISTINTO: "La conversacion ya no es de este numero",
  CONTACTO_CAMBIO: "La conversacion cambio de contacto",
  CONVERSACION_DESACTIVADA: "La conversacion esta desactivada",
  CONVERSACION_NO_ENCONTRADA: "La conversacion ya no existe",
  HILO_DEL_EQUIPO: "Es un numero del equipo",
  EXCLUSION_VIGENTE: "Pidio no recibir estos mensajes",
  SOSPECHA_DE_BAJA: "Tiene una posible baja sin revisar",
  MARKETING_META: "Bloqueo la publicidad de este negocio en WhatsApp",
  CONSENTIMIENTO_DE_DATOS_RECHAZADO: "No autorizo el tratamiento de sus datos",
  POSIBLE_BAJA_SIN_REGISTRAR: "Su ultimo mensaje parece pedir que no le escriban",
  CONTACTADO_RECIENTEMENTE: "Otra campana le escribio hace poco",
  REVALIDACION_EN_LA_BASE: "Algo cambio justo antes de enviarlo",
  CAMPANA_CANCELADA: "La campana se cancelo antes de su turno",
  SIN_CONFIRMACION: "Meta no confirmo el resultado: no se reenvia",
  NO_SE_PUEDE_ENTREGAR: "Meta no puede entregarle mensajes (131026)",
  LIMITE_DE_MARKETING_DE_META: "Meta limito la publicidad que recibe esta persona (131049)",
  RECHAZADO_POR_META: "Meta lo rechazo",
  META_SIGUIO_LIMITANDO: "Meta siguio pidiendo esperar tras varios intentos",
};

/** Por que esta pausada una campana. */
export const MOTIVO_DE_PAUSA: Record<string, string> = {
  POR_UNA_PERSONA: "La pauso una persona",
  PLANTILLA_NO_DISPONIBLE: "La plantilla ya no se puede enviar (Meta la pauso, deshabilito o borro)",
  PLANTILLA_CAMBIO: "La plantilla cambio en Meta desde que se confirmo",
  CANAL_NO_DISPONIBLE: "El numero de WhatsApp se desconecto",
  NUMERO_FUERA_DE_LA_CUENTA: "El numero ya no es de la cuenta de la plantilla",
  NEGOCIO_NO_OPERATIVO: "El negocio no esta activo",
  SIN_CUENTA_DE_META: "La cuenta de WhatsApp Business se desconecto",
  FALTA_DE_PAGO_EN_META: "Meta pide un metodo de pago para enviar plantillas",
  CUENTA_BLOQUEADA_EN_META: "Meta bloqueo la cuenta",
  PERMISOS_DE_META: "La conexion con Meta perdio permisos (token)",
  PLANTILLA_RECHAZADA_POR_META: "Meta rechazo la plantilla o sus variables",
  RECHAZOS_SEGUIDOS: "Meta rechazo varios envios seguidos con el mismo error",
};

export function texto(mapa: Record<string, string>, codigo: string | null | undefined): string {
  if (!codigo) return "";
  return mapa[codigo] ?? codigo;
}

// ------------------------------------------------------------------ horario

const ORDEN: Weekday[] = DIAS.map((d) => d.id);

/**
 * El horario en frases cortas: "Lunes a viernes, 07:00 a 19:00", "Sabado,
 * 08:00 a 15:00". Los dias seguidos con la misma franja se agrupan.
 */
export function horarioLegible(s: CampaignSchedule): string[] {
  const porDia = new Map(s.days.map((d) => [d.day, d]));
  const frases: string[] = [];
  let i = 0;
  while (i < ORDEN.length) {
    const d = porDia.get(ORDEN[i]);
    if (!d) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < ORDEN.length) {
      const otro = porDia.get(ORDEN[j + 1]);
      if (!otro || otro.from !== d.from || otro.to !== d.to) break;
      j++;
    }
    const nombre = (k: number) => DIAS[k].nombre;
    const dias = j === i ? nombre(i) : j === i + 1 ? `${nombre(i)} y ${nombre(j).toLowerCase()}` : `${nombre(i)} a ${nombre(j).toLowerCase()}`;
    frases.push(`${dias}, ${d.from} a ${d.to}`);
    i = j + 1;
  }
  if (frases.length === 0) frases.push("Ningun dia");
  frases.push(s.skipHolidays ? "Sin festivos" : "Tambien en festivos");
  return frases;
}

/** Lo que falla en una franja, o null. */
export function problemaDeLaFranja(desde: string, hasta: string): string | null {
  if (!/^\d{2}:\d{2}$/.test(desde) || !/^\d{2}:\d{2}$/.test(hasta)) return "Escribe las horas como HH:MM";
  if (desde >= hasta) return "La hora de inicio tiene que ser anterior a la de fin";
  return null;
}

/** Si una franja cabe dentro del limite de la plataforma para ese dia. */
export function dentroDelLimite(dia: Weekday, desde: string, hasta: string, limite: CampaignSchedule): boolean {
  const tope = limite.days.find((d) => d.day === dia);
  return !!tope && desde >= tope.from && hasta <= tope.to;
}

// ----------------------------------------------------------------- momentos

/**
 * Un instante para leer en la zona de la campana: "vie 24 oct, 8:00 a. m.".
 * Siempre con la zona dicha: nunca la del navegador.
 */
export function cuando(iso: string | null | undefined, zona = "America/Bogota"): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: zona,
  })
    .format(new Date(iso))
    // "jue., 22 de oct., 2:04 p. m." -> "jue, 22 de oct, 2:04 p. m.": fuera el
    // punto de las abreviaturas, no el de "p. m.".
    .replace(/(\p{L}{3,})\./gu, "$1")
    .replace(/\s+/g, " ");
}

/**
 * El instante de una hora de reloj en esa zona: "2026-10-24" y "08:00" en
 * Bogota son 2026-10-24T13:00:00Z. Para programar el inicio sin depender de la
 * zona del navegador.
 */
export function instanteEn(dia: string, hora: string, zona: string): string {
  const [a, m, d] = dia.split("-").map(Number);
  const [h, min] = hora.split(":").map(Number);
  const comoUtc = Date.UTC(a, m - 1, d, h, min);
  // Lo que marca el reloj de esa zona en ese instante UTC; la diferencia es su desfase.
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: zona,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(comoUtc));
  const v = (t: string) => Number(partes.find((p) => p.type === t)?.value);
  const enLaZona = Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute"));
  return new Date(comoUtc - (enLaZona - comoUtc)).toISOString();
}

/** La duracion de la campana en palabras: "unos 15 minutos", "unas 2 horas". */
export function duracionLegible(desde: string | null, hasta: string | null): string {
  if (!desde || !hasta) return "";
  const minutos = Math.max(1, Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / 60000));
  if (minutos < 60) return minutos === 1 ? "un minuto" : `unos ${minutos} minutos`;
  const horas = Math.round(minutos / 60);
  return horas === 1 ? "una hora" : `unas ${horas} horas`;
}

// ---------------------------------------------------------------- variables

/** Las variables con que abre el formulario: {{1}} con el nombre del contacto, el resto fijas. */
export function variablesIniciales(cuantas: number): CampaignVariable[] {
  return Array.from({ length: cuantas }, (_, i) => ({
    position: i + 1,
    source: i === 0 ? "CONTACT_NAME" : "FIXED",
    value: i === 0 ? "cliente" : "",
  }));
}

/** Lo que impide usar las variables, o null. El servidor exige lo mismo. */
export function problemaDeLasVariables(variables: CampaignVariable[]): string | null {
  for (const v of variables) {
    const limpio = v.value.trim();
    if (!limpio) {
      return v.source === "FIXED"
        ? `Escribe el texto de {{${v.position}}}`
        : `Escribe que poner en {{${v.position}}} si el contacto no tiene nombre`;
    }
    if (limpio.length > 200) return `El texto de {{${v.position}}} pasa de 200 caracteres`;
  }
  return null;
}

/**
 * Una vista previa mientras se escribe, con un nombre de ejemplo. La que vale
 * es la del servidor al revisar: sale de la misma funcion que el envio.
 */
export function vistaPreviaLocal(cuerpo: string, variables: CampaignVariable[], nombre = "Laura"): string {
  return cuerpo.replace(/\{\{\s*(\d+)\s*\}\}/g, (todo, n: string) => {
    const v = variables.find((x) => x.position === Number(n));
    if (!v) return todo;
    const valor = v.source === "CONTACT_NAME" ? nombre : v.value.trim();
    return valor || todo;
  });
}

/** La llave de una confirmacion: la misma en cada reintento de ese envio. */
export function nuevaLlave(): string {
  return `cmp-${crypto.randomUUID()}`;
}

// ----------------------------------------------------------------- progreso

export interface Progreso {
  total: number;
  enCola: number;
  enviados: number;
  rechazados: number;
  inciertos: number;
  omitidos: number;
  entregados: number;
  leidos: number;
  fallidos: number;
  /** Lo que ya no va a cambiar (enviado, rechazado, incierto u omitido), de 0 a 100. */
  porcentaje: number;
}

export function progreso(c: Pick<Campaign, "recipientsTotal" | "counts">): Progreso {
  const e = c.counts.byStatus;
  const n = (k: CampaignRecipientStatus) => e[k] ?? 0;
  const meta = c.counts.byProviderStatus;
  const enviados = n("ACCEPTED");
  const rechazados = n("REJECTED");
  const inciertos = n("AMBIGUOUS");
  const omitidos = n("SKIPPED");
  const total = c.recipientsTotal;
  const hechos = enviados + rechazados + inciertos + omitidos;
  return {
    total,
    enCola: n("PENDING") + n("CLAIMED") + n("SENDING"),
    enviados,
    rechazados,
    inciertos,
    omitidos,
    entregados: (meta.DELIVERED ?? 0) + (meta.READ ?? 0),
    leidos: meta.READ ?? 0,
    fallidos: meta.FAILED ?? 0,
    porcentaje: total === 0 ? 100 : Math.round((hechos / total) * 100),
  };
}

export function terminada(c: Pick<Campaign, "status">): boolean {
  return c.status === "COMPLETED" || c.status === "CANCELLED";
}

// ------------------------------------------------------------- envio unico

/**
 * Margen para decir "empieza ya": entre la revision (o la confirmacion) y la
 * siguiente vuelta del trabajador pasan unos segundos.
 */
const ENSEGUIDA_MS = 60_000;

/**
 * Si la campana se programo para mas tarde. La fase 2 lo permitia; hoy las
 * nuevas son de envio unico y empiezan al confirmar, pero las que ya se
 * programaron siguen esperando su hora. Se reconoce porque su "no antes de" es
 * posterior a la confirmacion.
 */
export function esProgramada(c: Pick<Campaign, "notBefore" | "createdAt">): boolean {
  return Date.parse(c.notBefore) - Date.parse(c.createdAt) > 1000;
}

/** La etiqueta corta de como va. Una de envio unico que aun no empezo esta "Por empezar", no "Programada". */
export function etiquetaDeSituacion(c: Pick<Campaign, "situation" | "notBefore" | "createdAt">): string {
  if (c.situation === "PROGRAMADA" && !esProgramada(c)) return "Por empezar";
  return SITUACION[c.situation] ?? c.situation;
}

/**
 * Cuando empieza un envio unico segun la revision: en cuanto se confirma, o
 * cuando abra el horario permitido si se confirma fuera de el. No promete
 * cuando termina ni que llegue: eso depende de Meta y de cada destinatario.
 */
export function inicioDelEnvio(inicio: string | null | undefined, zona: string, ahora: Date = new Date()): string {
  if (!inicio) return "El horario permitido no abre en las proximas dos semanas";
  return empiezaEnseguida(inicio, ahora)
    ? "Empieza en cuanto confirmes"
    : `Fuera del horario permitido: empieza el ${cuando(inicio, zona)}`;
}

/** Si un inicio es ya (en la siguiente vuelta del trabajador) y no cuando abra el horario. */
export function empiezaEnseguida(inicio: string | null | undefined, ahora: Date = new Date()): boolean {
  return !!inicio && Date.parse(inicio) - ahora.getTime() <= ENSEGUIDA_MS;
}

/** Lo que dice la cabecera de la campana sobre cuando sigue. */
export function situacionLegible(
  c: Pick<Campaign, "situation" | "nextAt" | "settings" | "notBefore" | "createdAt">,
  ahora: Date = new Date(),
): string {
  const zona = c.settings.schedule.timeZone;
  switch (c.situation) {
    case "PROGRAMADA":
      if (!esProgramada(c)) {
        // Envio unico que todavia no empezo: en la siguiente vuelta, o cuando abra el horario.
        if (!c.nextAt) return "Por empezar: el horario permitido no abre en las proximas dos semanas";
        return empiezaEnseguida(c.nextAt, ahora)
          ? "Por empezar: sale en unos segundos"
          : `Por empezar: fuera del horario permitido, empieza el ${cuando(c.nextAt, zona)}`;
      }
      return c.nextAt ? `Programada: empieza el ${cuando(c.nextAt, zona)}` : "Programada: el horario no abre en las proximas dos semanas";
    case "ESPERANDO_HORARIO":
      return c.nextAt ? `Fuera del horario: sigue el ${cuando(c.nextAt, zona)}` : "Fuera del horario";
    case "ENVIANDO":
      return `Enviando, ${c.settings.messagesPerMinute} por minuto como mucho`;
    case "FRENADA_POR_META":
      return `Meta pidio bajar el ritmo: sigue despues de ${cuando(c.nextAt, zona)}`;
    case "ENVIOS_APAGADOS":
      return "Los envios de campanas estan apagados en la plataforma: no sale nada hasta que se enciendan";
    default:
      return SITUACION[c.situation] ?? c.situation;
  }
}
