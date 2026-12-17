import type { Aviso } from "./atencion";

/** Lo que hace falta mirar para saber si algo necesita atencion. */
export interface EstadoDelNegocio {
  whatsappConectado: boolean;
  canales: { provider: string; tokenVencido?: boolean; diasParaVencer?: number | null }[];
  agentes: { enabled: boolean; autoReply: boolean }[];
  conocimientoListo: boolean;
  cupo: { agotado: boolean; cerca: boolean; porcentaje: number; llavePropia: boolean } | null;
  esperan: number;
}

const NOMBRE: Record<string, string> = {
  META: "WhatsApp",
  YCLOUD: "WhatsApp",
  INSTAGRAM: "Instagram",
  FACEBOOK: "Facebook",
  EMAIL: "el correo",
};

/**
 * Que necesita atencion hoy, y en que orden.
 *
 * Primero lo que ya no funciona (un canal caido, el agente callado), despues
 * lo que se va a acabar o falta terminar. Es una lista corta a proposito: si
 * todo se avisa, nada se lee.
 */
export function avisosDe(e: EstadoDelNegocio): Aviso[] {
  const avisos: Aviso[] = [];

  if (!e.whatsappConectado) {
    avisos.push({
      id: "whatsapp",
      nivel: "alta",
      titulo: "Conecta tu WhatsApp",
      texto: "Hasta que no enlaces tu numero, los mensajes de tus clientes no llegan a la bandeja.",
      href: "/ajustes/cuentas/whatsapp",
      accion: "Conectar numero",
    });
  }

  for (const c of e.canales) {
    const nombre = NOMBRE[c.provider] ?? c.provider;
    if (c.tokenVencido) {
      avisos.push({
        id: `vencido-${c.provider}`,
        nivel: "alta",
        titulo: `${nombre} dejo de recibir mensajes`,
        texto: "El permiso que le diste vencio. Vuelve a conectarlo y todo sigue como estaba.",
        href: "/ajustes/cuentas",
        accion: "Volver a conectar",
      });
    } else if (c.diasParaVencer != null && c.diasParaVencer <= 7) {
      avisos.push({
        id: `vence-${c.provider}`,
        nivel: "media",
        titulo: `El permiso de ${nombre} vence en ${c.diasParaVencer} ${c.diasParaVencer === 1 ? "dia" : "dias"}`,
        texto: "Renuevalo antes para que no deje de recibir mensajes.",
        href: "/ajustes/cuentas",
        accion: "Renovar",
      });
    }
  }

  if (e.cupo && !e.cupo.llavePropia) {
    if (e.cupo.agotado) {
      avisos.push({
        id: "cupo-agotado",
        nivel: "alta",
        titulo: "Se acabo el cupo de IA: tu agente no esta contestando",
        texto: "Los mensajes siguen llegando para tu equipo. Pide una recarga o conecta tu propia llave.",
        href: "/ajustes/planes#tu-ia",
        accion: "Ver opciones",
      });
    } else if (e.cupo.cerca) {
      avisos.push({
        id: "cupo-cerca",
        nivel: "media",
        titulo: `Llevas el ${e.cupo.porcentaje}% del cupo de IA del mes`,
        texto: "Cuando se acabe, el agente dejara de contestar hasta que recargues o conectes tu propia llave.",
        href: "/ajustes/planes",
        accion: "Ver mi plan",
      });
    }
  }

  const activos = e.agentes.filter((a) => a.enabled);
  const contestando = activos.some((a) => a.autoReply);
  if (e.whatsappConectado && e.agentes.length === 0) {
    avisos.push({
      id: "sin-agente",
      nivel: "media",
      titulo: "Todavia no tienes un agente de IA",
      texto: "Crealo en un minuto: le cuentas tu negocio y el contesta cuando tu no estas.",
      href: "/agentes/nuevo",
      accion: "Crear agente",
    });
  } else if (activos.length > 0 && !contestando) {
    avisos.push({
      id: "solo-sugiere",
      nivel: "media",
      titulo: "Tu agente solo sugiere, no contesta",
      texto: "Enciende la respuesta automatica para que atienda solo. Siempre puedes apagarla.",
      href: "/agentes",
      accion: "Revisar agente",
    });
  } else if (contestando && !e.conocimientoListo) {
    avisos.push({
      id: "sin-conocimiento",
      nivel: "media",
      titulo: "Tu agente contesta sin conocer tu negocio",
      texto: "Subele tu catalogo, precios y preguntas frecuentes para que responda con datos reales.",
      href: "/conocimiento",
      accion: "Subir conocimiento",
    });
  }

  if (e.esperan >= 5) {
    avisos.push({
      id: "esperan",
      nivel: "media",
      titulo: `${e.esperan} chats esperan respuesta`,
      texto: "Se estan acumulando. Revisa la bandeja o reparte los chats entre tu equipo.",
      href: "/inbox",
      accion: "Ir a chats",
    });
  }

  return avisos.sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === "alta" ? -1 : 1));
}
