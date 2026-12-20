import type { AgentAction, AgentChannel, AgentTools } from "@/types";

/**
 * Lo que un agente puede hacer, dicho como lo entiende el dueno.
 *
 * <h3>Las herramientas salen del backend</h3>
 *
 * Antes habia aqui una copia de cada herramienta con su titulo para personas, y
 * lo que no estaba en la copia no se ensenaba: preparar_pedido, consultar_sedes o
 * anotar_dato existian y la pantalla de alta las callaba. Desde el gobierno de
 * herramientas (fase 4) cada herramienta trae del backend su etiqueta y su linea
 * para personas (las del catalogo), y esta lista ya no existe.
 *
 * Lo que SI sigue aqui son las capacidades que no son herramientas -contestar con
 * el conocimiento, el seguimiento, las campanas, lo propio del canal-: no se
 * invocan, no estan en el catalogo y conservan su estructura.
 */
export type AccionVisible = { id: string; titulo: string; para: string };

export const ACCION_CONOCIMIENTO: AccionVisible = {
  id: "conocimiento",
  titulo: "Responder con tu conocimiento",
  para: "Usa lo que subiste en Conocimiento y lo que le escribas en Comportamiento. No inventa precios ni plazos.",
};

/**
 * Lo que hace por su cuenta, sin ser una accion que se invoque.
 *
 * Son cosas que el agente hace siempre y que nadie veia en la lista, y por eso
 * "las herramientas se quedan cortas": la lista solo traia lo invocable.
 */
export function capacidadesDelCanal(channel: AgentChannel | null): AccionVisible[] {
  const comunes: AccionVisible[] = [
    ACCION_CONOCIMIENTO,
    {
      id: "seguimiento",
      titulo: "Hacer seguimiento si el cliente calla",
      para: "Manda el \"¿Sigues ahi?\" y la despedida con los tiempos de Ajustes de la bandeja > Automático.",
    },
    {
      id: "campanas",
      titulo: "Enfocarse segun el anuncio del que llega",
      para: "Si tienes Campanas, prioriza el servicio de la pauta por la que escribio el cliente.",
    },
  ];

  if (channel === "INSTAGRAM" || channel === "FACEBOOK") {
    const red = channel === "INSTAGRAM" ? "Instagram" : "Facebook";
    return [
      {
        id: "comentarios",
        titulo: `Contestar los comentarios de ${red}`,
        para: "Solo los que piden informacion. Contesta en publico en una frase -sin precios ni enlaces- y le escribe al interno con el detalle.",
      },
      {
        id: "dm",
        titulo: "Seguir la conversacion por mensaje directo",
        para: `Atiende los mensajes de ${red} como un chat normal, con estas mismas instrucciones.`,
      },
      {
        id: "a_whatsapp",
        titulo: "Mandar a la persona a tu WhatsApp",
        para: "Si en Comportamiento le dices a que numero, invita a seguir por alli cuando toque cotizar o dar datos.",
      },
      ...comunes,
    ];
  }
  return comunes;
}

/** Las herramientas del negocio con la copia del backend (GET .../agents/actions). Ninguna se esconde. */
export function accionesVisibles(actions: AgentAction[]): AccionVisible[] {
  return actions.map((a) => ({
    id: a.id,
    titulo: a.label || a.id,
    para: a.derived ? `${a.summary} Depende de la configuracion del agente.`.trim() : a.summary,
  }));
}

/**
 * Las herramientas de un agente que se esta creando, con lo elegido: la
 * obligatoria, las manuales marcadas y las que salen de su configuracion (que se
 * activan despues, con sus datos o sus documentos).
 */
export function accionesDeLaSeleccion(vista: AgentTools, seleccion: ReadonlySet<string>): AccionVisible[] {
  return vista.tools
    .filter((h) => h.mandatory || h.derived || seleccion.has(h.key))
    .map((h) => ({
      id: h.key,
      titulo: h.label,
      para: h.derived ? `${h.description} Depende de la configuracion del agente.`.trim() : h.description,
    }));
}

/** Todo lo que puede hacer, para la pantalla: lo del canal y sus herramientas. */
export function todoLoQuePuede(acciones: AccionVisible[], channel: AgentChannel | null): AccionVisible[] {
  return [...capacidadesDelCanal(channel), ...acciones];
}

const NOMBRE_DEL_CANAL: Record<string, string> = {
  META: "WhatsApp",
  INSTAGRAM: "Instagram",
  FACEBOOK: "Facebook",
};

export function guiaParaIaExterna(
  negocio: string,
  acciones: AccionVisible[],
  channel: AgentChannel | null = null,
): string {
  const canal = channel ? NOMBRE_DEL_CANAL[channel] : "WhatsApp";
  const lista = todoLoQuePuede(acciones, channel)
    .map((a) => `- ${a.titulo}: ${a.para}`)
    .join("\n");

  const extraRedes =
    channel === "INSTAGRAM" || channel === "FACEBOOK"
      ? `
Como es de ${canal}, el manual tiene que decir ademas:
- Que contestar en publico debajo de un comentario (una frase, sin precios, sin datos personales, sin enlaces).
- Cuando escribirle al interno y que decirle ahi.
- Cuando mandar a la persona al WhatsApp del negocio, y a que numero.
`
      : "";

  return `Quiero el manual de un agente de ${canal} para ${negocio}, en fuldu.

El agente SOLO puede hacer esto. Nada mas:
${lista}

No puede cobrar, despachar, modificar pedidos ni inventar precios.
No escribas nombres tecnicos ni nada que parezca codigo: describe cada accion con palabras del negocio.
${extraRedes}
Devuelveme en espanol de Colombia:
1. Nombre corto (2 o 3 palabras)
2. Funcion, en una linea
3. Temas, palabras sueltas separadas por comas
4. Tono: CERCANO, PROFESIONAL, BREVE o DETALLADO
5. El comportamiento en imperativo y concreto: que debe hacer, que NO, y cuando pasar a una persona.

Luego pego tu respuesta en fuldu → Agentes → Nuevo agente.`;
}
