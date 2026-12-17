import { formatMoneda } from "@/lib/format";
import { PEDIDOS_PENDIENTES } from "@/lib/indicadores";
import type { InboxChannel, InboxNow, PqrsMetrics, SalesOverview, UsoDeWhatsapp } from "@/types";

import type { Aviso } from "./atencion";

/**
 * Lo que el inicio revisa para decir que hay que atender hoy (TRV-01).
 *
 * Cada fuente tiene tres estados: `undefined` = no aplica (el modulo esta
 * apagado o quien mira no tiene permiso para esa pantalla), `null` = aplica
 * pero no se pudo leer, y el dato. Lo que no se pudo leer no se da por bueno.
 */
export interface DatosParaAtender {
  bandeja: InboxNow | null;
  ventas?: SalesOverview | null;
  pqrs?: PqrsMetrics | null;
  /** Solo para quien puede abrir Ajustes → Cuentas, que es donde se arregla. */
  canales?: InboxChannel[] | null;
  usoDeWhatsapp?: UsoDeWhatsapp | null;
}

export interface QueAtender {
  avisos: Aviso[];
  /** Lo que se miro y salio limpio o con aviso, en palabras: "los chats", "los pedidos". */
  revisado: string[];
  /** Lo que aplicaba y no se pudo leer. */
  sinRevisar: string[];
}

/** Un cliente que escribio de ultimo y lleva mas de esto sin respuesta pide atencion. */
export const MINUTOS_SIN_RESPUESTA = 15;
/** Un pedido sin pagar con mas de esto se esta enfriando (COM-03). */
export const HORAS_PEDIDO_PENDIENTE = 24;
/** Una PQRS abierta con mas de esto ya no es de hoy (PQR-02). No es un plazo legal. */
export const DIAS_PQRS_PENDIENTE = 2;
/** Un permiso de canal que vence en estos dias o menos se avisa. */
export const DIAS_PARA_RENOVAR = 7;

const CANAL: Record<string, { nombre: string; href: string }> = {
  META: { nombre: "WhatsApp", href: "/ajustes/cuentas/whatsapp" },
  YCLOUD: { nombre: "WhatsApp", href: "/ajustes/cuentas/whatsapp" },
  INSTAGRAM: { nombre: "Instagram", href: "/ajustes/cuentas/instagram" },
  FACEBOOK: { nombre: "Messenger", href: "/ajustes/cuentas/facebook" },
  EMAIL: { nombre: "Correo", href: "/ajustes/cuentas/correo" },
};

const DIA = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", timeZone: "America/Bogota" });

function plural(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`;
}

/**
 * Que hay que atender hoy, en orden: primero lo que ya no funciona o tiene a
 * un cliente esperando, despues lo que se esta enfriando o se va a vencer.
 *
 * Cada aviso sale de un conteo hecho en el servidor sobre todo el negocio,
 * con su umbral escrito, y solo si el conteo no es cero. Una lista vacia es la
 * respuesta buena: nada pendiente.
 */
export function queAtender(d: DatosParaAtender): QueAtender {
  const altas: Aviso[] = [];
  const medias: Aviso[] = [];
  const revisado: string[] = [];
  const sinRevisar: string[] = [];

  if (d.canales !== undefined) {
    if (d.canales === null) {
      sinRevisar.push("los canales");
    } else {
      revisado.push("los canales");
      avisosDeCanales(d.canales, altas, medias);
    }
  }

  if (d.usoDeWhatsapp !== undefined) {
    if (d.usoDeWhatsapp === null) {
      sinRevisar.push("el pago de WhatsApp");
    } else {
      revisado.push("el pago de WhatsApp");
      const sinPago = d.usoDeWhatsapp.canales.filter((c) => c.faltaDePagoDesde);
      if (sinPago.length > 0) {
        const desde = sinPago
          .map((c) => c.faltaDePagoDesde!)
          .sort()
          .at(-1)!;
        const numeros = sinPago.map((c) => c.numero).filter(Boolean);
        altas.push({
          id: "whatsapp-sin-pago",
          nivel: "alta",
          titulo: "Meta esta frenando tus envios de WhatsApp por falta de pago",
          texto: `Meta rechazo un envio el ${DIA.format(new Date(desde))}${
            numeros.length > 0 ? ` (${numeros.join(", ")})` : ""
          } porque la cuenta no tiene metodo de pago. No salen plantillas hasta que lo agregues.`,
          href: "/ajustes/cuentas/whatsapp",
          accion: "Ver como arreglarlo",
        });
      }
    }
  }

  if (d.bandeja === null) {
    sinRevisar.push("los chats");
  } else {
    revisado.push("los chats");
    const esperan = d.bandeja.waitingOver15Min;
    if (esperan > 0) {
      altas.push({
        id: "clientes-esperando",
        nivel: "alta",
        titulo: `${plural(esperan, "cliente espera", "clientes esperan")} respuesta hace mas de ${MINUTOS_SIN_RESPUESTA} minutos`,
        texto: "Chats abiertos en los que el cliente escribio de ultimo y nadie le ha contestado.",
        href: "/inbox",
        accion: "Ir a chats",
      });
    }
    const derivadas = d.bandeja.handedOffUnattended;
    if (derivadas > 0) {
      altas.push({
        id: "derivadas-sin-atender",
        nivel: "alta",
        titulo: `${plural(derivadas, "chat derivado", "chats derivados")} a una persona sin atender`,
        texto: "El agente los paso al equipo y nadie del equipo ha escrito desde entonces.",
        href: "/inbox",
        accion: "Ir a chats",
      });
    }
  }

  if (d.ventas !== undefined) {
    if (d.ventas === null) {
      sinRevisar.push("los pedidos");
    } else {
      revisado.push("los pedidos");
      const p = d.ventas.pending;
      const viejos = p.oneToThreeDays + p.overThreeDays;
      if (viejos > 0) {
        const monto = formatMoneda(p.oneToThreeDaysCents + p.overThreeDaysCents, d.ventas.currency);
        medias.push({
          id: "pedidos-pendientes",
          nivel: "media",
          titulo: `${plural(viejos, "pedido sin pagar", "pedidos sin pagar")} hace mas de ${HORAS_PEDIDO_PENDIENTE} horas`,
          texto: `${p.overThreeDays > 0 ? `${p.overThreeDays} de mas de 3 dias. ` : ""}Suman ${monto}: no es una deuda, son pedidos que nadie ha pagado ni cancelado.`,
          href: PEDIDOS_PENDIENTES,
          accion: "Ver pendientes",
        });
      }
    }
  }

  if (d.pqrs !== undefined) {
    if (d.pqrs === null) {
      sinRevisar.push("las PQRS");
    } else {
      revisado.push("las PQRS");
      const p = d.pqrs.pending;
      const viejas = p.twoTo7Days + p.over7Days;
      if (viejas > 0) {
        medias.push({
          id: "pqrs-pendientes",
          nivel: "media",
          titulo: `${plural(viejas, "PQRS abierta", "PQRS abiertas")} hace mas de ${DIAS_PQRS_PENDIENTE} dias`,
          texto: `${p.over7Days > 0 ? `${p.over7Days} con mas de 7 dias. ` : ""}Abiertas o en proceso, contadas desde que se registraron.`,
          href: "/pqrs#casos",
          accion: "Ver casos",
        });
      }
    }
  }

  return { avisos: [...altas, ...medias], revisado, sinRevisar };
}

/**
 * Un aviso por tipo de canal, no por canal: dos numeros de WhatsApp vencidos
 * se arreglan en la misma pantalla. Lo vencido gana a lo que esta por vencer.
 */
function avisosDeCanales(canales: InboxChannel[], altas: Aviso[], medias: Aviso[]) {
  const porNombre = new Map<string, { href: string; vencidos: number; dias: number | null }>();
  for (const c of canales) {
    const canal = CANAL[c.provider];
    if (!canal) continue;
    const g = porNombre.get(canal.nombre) ?? { href: canal.href, vencidos: 0, dias: null };
    if (c.tokenVencido) g.vencidos += 1;
    else if (c.diasParaVencer != null && c.diasParaVencer <= DIAS_PARA_RENOVAR) {
      g.dias = g.dias == null ? c.diasParaVencer : Math.min(g.dias, c.diasParaVencer);
    }
    porNombre.set(canal.nombre, g);
  }

  for (const [nombre, g] of porNombre) {
    if (g.vencidos > 0) {
      altas.push({
        id: `canal-vencido-${nombre}`,
        nivel: "alta",
        titulo: `${nombre} dejo de recibir mensajes`,
        texto: `El permiso de conexion vencio${g.vencidos > 1 ? ` en ${g.vencidos} cuentas` : ""}. Vuelve a conectarlo y todo sigue como estaba.`,
        href: g.href,
        accion: "Volver a conectar",
      });
    } else if (g.dias != null) {
      const cuando = g.dias <= 0 ? "hoy" : `en ${plural(g.dias, "dia", "dias")}`;
      medias.push({
        id: `canal-por-vencer-${nombre}`,
        nivel: "media",
        titulo: `El permiso de ${nombre} vence ${cuando}`,
        texto: "Renuevalo antes para que no deje de recibir mensajes.",
        href: g.href,
        accion: "Renovar",
      });
    }
  }
}
