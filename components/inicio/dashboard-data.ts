import type { Conversation, InboxChannel, InboxMetrics, InboxNow, InboxProvider } from "@/types";

export type AtenciónEstado = "urgente" | "atencion" | "oportunidad" | "resuelto";

export type AtenciónItem = {
  id: string;
  nombre: string;
  canal: string;
  motivo: string;
  esperandoMin: number;
  estado: AtenciónEstado;
  etiqueta: string;
};

export type ActividadEvento = {
  id: string;
  titulo: string;
  detalle: string;
  hace: string;
  href?: string;
};

/**
 * Las palabras que hacen de una etiqueta una "de venta". La lista que manda es
 * la del backend (EstadoDeLaBandeja.ETIQUETA_DE_VENTA), que cuenta los
 * contadores; esta solo rotula las filas de la lista de recientes y tiene que
 * decir lo mismo.
 */
const ETIQUETA_DE_VENTA = /prospecto|cotiz|oportun|lead|venta|comercial/i;

function minutosDesde(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
}

function etiquetaCanal(c: Conversation): string {
  if (c.channelLabel) return c.channelLabel;
  switch (c.channel) {
    case "instagram":
      return "Instagram";
    case "facebook":
    case "messenger":
      return "Messenger";
    case "gmail":
      return "Correo";
    case "telegram":
      return "Telegram";
    default:
      return "WhatsApp";
  }
}

function esOportunidad(c: Conversation): boolean {
  if (c.followUpAt) return true;
  return c.tags.some((t) => ETIQUETA_DE_VENTA.test(t.name));
}

/**
 * Los chats RECIENTES que piden algo, ordenados por urgencia.
 *
 * Es una lista sobre la pagina de chats mas recientes, no un conteo: los
 * totales salen del servidor ({@link contadoresOperativos}). Solo entra lo que
 * de verdad pide algo -el cliente escribio de ultimo, nadie lo ha leido, esta
 * asignado o tiene seguimiento o etiqueta de venta-; antes cualquier chat
 * abierto salia como "Requiere atencion" aunque ya estuviera contestado.
 *
 * "Asignada" y no "Escalado": asignar un chat a alguien no es escalarlo.
 */
export function priorizarAtencion(items: Conversation[]): AtenciónItem[] {
  const abiertas = items.filter((c) => c.status === "OPEN");
  const filas = abiertas.flatMap((c) => {
    const esperandoMin = minutosDesde(c.lastMessageAt);
    const esperando = c.lastMessageDirection === "INBOUND";
    const asignada = Boolean(c.assignedTo);
    const oportunidad = esOportunidad(c);
    if (!esperando && !c.unread && !asignada && !oportunidad) return [];

    let estado: AtenciónEstado = "atencion";
    let etiqueta = "Esperando respuesta";
    if (esperando && esperandoMin >= 15) {
      estado = "urgente";
      etiqueta = "Sin respuesta +15 min";
    } else if (esperando) {
      estado = "atencion";
      etiqueta = "Esperando respuesta";
    } else if (c.unread) {
      estado = "atencion";
      etiqueta = "Sin leer";
    } else if (asignada) {
      estado = "atencion";
      etiqueta = "Asignada";
    } else {
      estado = "oportunidad";
      etiqueta = c.followUpAt ? "Con seguimiento" : "Etiqueta de venta";
    }

    return [
      {
        id: c.id,
        nombre: c.displayName,
        canal: etiquetaCanal(c),
        motivo: (c.lastMessagePreview ?? "Sin mensajes").slice(0, 72),
        esperandoMin,
        estado,
        etiqueta,
        _score:
          (esperando && esperandoMin >= 15 ? 1000 : 0) +
          (esperando ? 400 : 0) +
          (asignada ? 300 : 0) +
          (oportunidad ? 200 : 0) +
          (c.unread ? 100 : 0) +
          (esperando ? esperandoMin : 0),
      },
    ];
  });

  return filas
    .sort((a, b) => b._score - a._score)
    .slice(0, 6)
    .map(({ _score: _, ...rest }) => rest);
}

/**
 * Los cuatro contadores del inicio, tal como los cuenta el servidor sobre
 * todas las conversaciones del negocio. Sin datos (el servidor no respondio)
 * van en null: la tarjeta dice "sin datos" en vez de pintar un cero.
 */
export function contadoresOperativos(ahora: InboxNow | null) {
  return {
    esperando: ahora?.waitingReply ?? null,
    esperandoMas15: ahora?.waitingOver15Min ?? null,
    derivadas: ahora?.handedOffUnattended ?? null,
    respondidasHoy: ahora?.repliedToday ?? null,
  };
}

/**
 * Quien escribio a los clientes en el periodo.
 *
 * Mensajes, no resoluciones: que la IA mande un mensaje no prueba que resolvio
 * nada. "IA" incluye mensajes automaticos (el "sigues ahi" y la despedida del
 * cierre automatico) que hoy no se pueden separar del agente.
 */
export function mensajesDelPeriodo(metricas: InboxMetrics | null) {
  if (!metricas) return null;
  const total = metricas.aiReplies + metricas.humanReplies;
  return {
    total,
    ia: metricas.aiReplies,
    equipo: metricas.humanReplies,
    pctIa: total > 0 ? metricas.aiShare : null,
  };
}

/**
 * Cuanto cambiaron las conversaciones nuevas frente a los dias justo
 * anteriores de la misma longitud. Null si antes no hubo ninguna: un "+100%"
 * sobre cero no dice nada.
 *
 * Antes se partia la serie diaria por la mitad, y como la serie no traia los
 * dias en cero, esa "mitad" no eran los dias anteriores.
 */
export function cambioDeVolumen(metricas: InboxMetrics | null): number | null {
  if (!metricas || metricas.previousNewConversations <= 0) return null;
  const antes = metricas.previousNewConversations;
  return Math.round(((metricas.newConversations - antes) / antes) * 100);
}

export function oportunidadesDe(ahora: InboxNow | null) {
  return {
    total: ahora?.opportunities ?? 0,
    etiquetaDeVenta: ahora?.withSalesTag ?? 0,
    seguimiento: ahora?.withFollowUp ?? 0,
    cotizacion: ahora?.withQuoteTag ?? 0,
  };
}

/** Un canal cuyo permiso vencio: hay que volver a conectarlo. */
function vencido(c: InboxChannel): boolean {
  return c.tokenVencido === true;
}

/**
 * Una fila por tipo de canal conectado, con sus conversaciones abiertas
 * contadas en el servidor y si alguno de sus numeros o cuentas tiene el
 * permiso vencido. Antes el numero salia de los 50 chats mas recientes y el
 * estado era "Conectado" siempre.
 */
export function canalesActivos(
  canales: InboxChannel[],
  ahora: InboxNow | null,
): {
  nombre: string;
  provider: InboxProvider;
  conversaciones: number | null;
  ok: boolean;
  href: string;
}[] {
  const abiertas = (...proveedores: InboxProvider[]) =>
    ahora ? proveedores.reduce((s, p) => s + (ahora.openByProvider[p] ?? 0), 0) : null;

  const filas: {
    nombre: string;
    provider: InboxProvider;
    conversaciones: number | null;
    ok: boolean;
    href: string;
  }[] = [];

  const whatsapp = canales.filter((c) => c.provider === "YCLOUD" || c.provider === "META");
  if (whatsapp.length > 0) {
    filas.push({
      nombre: "WhatsApp",
      provider: "META",
      conversaciones: abiertas("META", "YCLOUD"),
      ok: !whatsapp.some(vencido),
      href: "/ajustes/cuentas/whatsapp",
    });
  }
  for (const [provider, nombre, href] of [
    ["INSTAGRAM", "Instagram", "/ajustes/cuentas/instagram"],
    ["FACEBOOK", "Messenger", "/ajustes/cuentas/facebook"],
    ["EMAIL", "Correo", "/ajustes/cuentas/correo"],
  ] as const) {
    const delTipo = canales.filter((c) => c.provider === provider);
    if (delTipo.length === 0) continue;
    filas.push({
      nombre,
      provider,
      conversaciones: abiertas(provider),
      ok: !delTipo.some(vencido),
      href,
    });
  }
  return filas;
}

/** Los canales con el permiso vencido, para la actividad reciente. */
export function canalesConProblema(canales: InboxChannel[]): { nombre: string; href: string }[] {
  return canalesActivos(canales, null)
    .filter((f) => !f.ok)
    .map((f) => ({ nombre: f.nombre, href: f.href }));
}

export function actividadReciente(opts: {
  atencion: AtenciónItem[];
  canalesProblema: { nombre: string; href: string }[];
}): ActividadEvento[] {
  const eventos: ActividadEvento[] = [];

  for (const p of opts.canalesProblema.slice(0, 1)) {
    eventos.push({
      id: `canal-${p.nombre}`,
      titulo: "Canal con el permiso vencido",
      detalle: `${p.nombre} requiere reconexión`,
      hace: "ahora",
      href: p.href,
    });
  }

  for (const a of opts.atencion.slice(0, 3)) {
    eventos.push({
      id: `att-${a.id}`,
      titulo: a.etiqueta,
      detalle: `${a.nombre} · ${a.canal}`,
      hace: haceTexto(a.esperandoMin),
      href: `/inbox/${a.id}`,
    });
  }

  return eventos.slice(0, 5);
}

function haceTexto(min: number): string {
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.floor(h / 24)} d`;
}

const HORA_EN_COLOMBIA = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  hourCycle: "h23",
  timeZone: "America/Bogota",
});

/**
 * El saludo segun la hora de Colombia.
 *
 * La zona va escrita porque esto corre en el servidor, que puede estar en UTC:
 * con getHours(), a las 2 de la tarde ya decia "Buenas noches".
 */
export function saludoSegunHora(ahora = new Date()): string {
  const h = Number(HORA_EN_COLOMBIA.format(ahora));
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}
