import type { AuditActorType, AuditEvent, AuditModule } from "@/types";

/**
 * De evento tecnico a frase que se entiende.
 *
 * Todo lo que la pantalla de registro dice en espanol se decide AQUI. No es
 * mania de centralizar: la misma accion aparece en la fila, en el filtro y en
 * el detalle, y con la traduccion repartida por los componentes acabarian
 * llamandose de tres formas distintas a la misma cosa. Ademas es lo unico que
 * hay que tocar cuando el backend anade una accion.
 *
 * El backend nunca manda texto para el usuario: manda la accion, el actor, el
 * recurso y un resumen corto del cambio. La frase se arma aqui.
 */

// ---------------------------------------------------------------- modulos

/** El nombre del modulo tal como lo llama el dueno, no como se llama el enum. */
export const MODULO_LABEL: Record<AuditModule, string> = {
  EQUIPO: "Equipo y permisos",
  CONFIGURACION: "Configuracion",
  CANALES: "Canales e integraciones",
  CONVERSACIONES: "Conversaciones",
  AGENTES: "Agentes y conocimiento",
  PQRS: "PQRS",
  VACANTES: "Vacantes",
  AGENDA: "Agenda",
  RESERVAS: "Reservas",
  CATALOGO: "Catalogo",
  FLOTA: "Flota",
  SOPORTE: "Soporte tecnico",
};

export const MODULOS = Object.keys(MODULO_LABEL) as AuditModule[];

// ---------------------------------------------------------------- acciones

type Cambio = { campo: string; antes: string; despues: string };

/** Lo que el backend puso en `summary`, ya partido. */
export type Resumen = {
  /** El texto suelto del principio: "Carlos Rojas", "caso PQRS-12". */
  prefijo: string | null;
  cambios: Cambio[];
};

type Accion = {
  /** El nombre de la accion. Es el titulo del detalle y la opcion del filtro. */
  etiqueta: string;
  /** Como se cuenta en la lista, ya con el sujeto delante. */
  frase: (r: Resumen, e: AuditEvent) => string;
};

/** "de Asesor a Administrador", o "" si el resumen no traia el cambio. */
function deA(r: Resumen, campo?: string): string {
  const c = campo ? r.cambios.find((x) => x.campo === campo) : r.cambios[0];
  if (!c) return "";
  return ` de ${valor(c.antes)} a ${valor(c.despues)}`;
}

/** El prefijo con un articulo delante, o una descripcion generica. */
function sobre(r: Resumen, generico: string): string {
  return r.prefijo ? ` ${r.prefijo}` : ` ${generico}`;
}

/**
 * Las frases, una por accion.
 *
 * Se escriben en pasado y sin el sujeto: quien lo hizo lo pone la fila, porque
 * cambia segun sea una persona, el agente o un proceso.
 */
const ACCION: Record<string, Accion> = {
  // ---- Equipo y permisos ----
  INVITATION_SENT: {
    etiqueta: "Invitacion enviada",
    frase: (r) => `invito a alguien al equipo:${sobre(r, "un integrante nuevo")}`,
  },
  INVITATION_ACCEPTED: {
    etiqueta: "Invitacion aceptada",
    frase: () => "acepto la invitacion y estreno su cuenta",
  },
  ROLE_CHANGED: {
    etiqueta: "Cambio de rol",
    frase: (r) => `cambio el rol de${sobre(r, " un integrante")},${deA(r, "rol")}`,
  },
  PERMISSION_PACK_CHANGED: {
    etiqueta: "Cambio en un paquete de permisos",
    frase: (r) => `${r.prefijo ?? "cambio un paquete de permisos"}`,
  },
  USER_DEACTIVATED: {
    etiqueta: "Acceso desactivado",
    frase: (r) => `quito el acceso a${sobre(r, " un integrante")}`,
  },
  USER_REACTIVATED: {
    etiqueta: "Acceso reactivado",
    frase: (r) => `devolvio el acceso a${sobre(r, " un integrante")}`,
  },
  PASSWORD_CHANGED: {
    etiqueta: "Contrasena restablecida",
    frase: () => "restablecio su contrasena desde el enlace del correo",
  },

  // ---- Configuracion ----
  BUSINESS_NAME_CHANGED: {
    etiqueta: "Cambio de nombre del negocio",
    frase: (r) => `cambio el nombre del negocio${deA(r, "nombre")}`,
  },
  BUSINESS_BRANDING_CHANGED: {
    etiqueta: "Cambio de identidad del negocio",
    frase: () => "cambio la identidad del negocio (NIT, tipo de persona o logo)",
  },
  BUSINESS_APPEARANCE_CHANGED: {
    etiqueta: "Cambio de apariencia",
    frase: () => "cambio la apariencia del panel",
  },
  BUSINESS_MODULES_CHANGED: {
    etiqueta: "Cambio de modulos",
    frase: () => "cambio que modulos tiene encendidos el negocio",
  },
  BUSINESS_PLAN_CHANGED: {
    etiqueta: "Cambio de plan",
    frase: (r) => `cambio el plan del negocio${deA(r, "plan")}`,
  },
  BUSINESS_STATUS_CHANGED: {
    etiqueta: "Cambio de estado del negocio",
    frase: (r) => {
      const c = r.cambios.find((x) => x.campo === "estado");
      if (!c) return "cambio el estado del negocio";
      return c.despues === "SUSPENDED"
        ? "suspendio el negocio: dejo de recibir y de enviar mensajes"
        : "reactivo el negocio: volvio a recibir y a enviar mensajes";
    },
  },
  DATA_PROCESSING_SETTINGS_CHANGED: {
    etiqueta: "Cambio en tratamiento de datos",
    frase: (r) => {
      const c = r.cambios.find((x) => x.campo.startsWith("pedir autorizacion"));
      if (!c) return "cambio la configuracion de tratamiento de datos";
      return c.despues === "true"
        ? "activo la peticion de autorizacion de datos a los clientes"
        : "desactivo la peticion de autorizacion de datos a los clientes";
    },
  },
  INSTAGRAM_AUTO_REPLY_SETTINGS_CHANGED: {
    etiqueta: "Cambio en comentarios de Instagram",
    frase: (r) => {
      const c = r.cambios.find((x) => x.campo.startsWith("respuesta automatica"));
      if (c && c.antes !== c.despues) {
        return c.despues === "true"
          ? "encendio la respuesta automatica a los comentarios de Instagram"
          : "apago la respuesta automatica a los comentarios de Instagram";
      }
      const k = r.cambios.find((x) => x.campo === "palabra clave");
      if (k) {
        return `cambio la palabra clave de la ${r.prefijo ?? "publicacion"}${deA(r, "palabra clave")}`;
      }
      const n = r.cambios.find((x) => x.campo === "numero de whatsapp");
      if (n) return "cambio el WhatsApp al que manda la respuesta automatica de Instagram";
      return "cambio la configuracion de comentarios de Instagram";
    },
  },
  AUTO_CLOSE_SETTINGS_CHANGED: {
    etiqueta: "Cambio en cierre automatico",
    frase: (r) => {
      const c = r.cambios.find((x) => x.campo.startsWith("cierre automatico"));
      if (!c) return "cambio la configuracion de cierre automatico";
      return c.despues === "true"
        ? "activo el cierre automatico de conversaciones"
        : "desactivo el cierre automatico de conversaciones";
    },
  },
  VOICE_LEARNING_SETTINGS_CHANGED: {
    etiqueta: "Cambio en aprendizaje automatico",
    frase: (r) => {
      // Primero el interruptor: si cambio, es lo que importa de este evento.
      const c = r.cambios.find((x) => x.campo === "aprendizaje automatico");
      if (c && c.antes !== c.despues) {
        return c.despues === "true"
          ? "encendio el aprendizaje automatico del agente"
          : "apago el aprendizaje automatico del agente";
      }
      const h = r.cambios.find((x) => x.campo === "hora");
      if (h && h.antes !== h.despues) {
        return `cambio la hora del aprendizaje automatico${deA(r, "hora")}`;
      }
      return "guardo la configuracion del aprendizaje automatico";
    },
  },
  DAILY_SUMMARY_SETTINGS_CHANGED: {
    etiqueta: "Cambio en el resumen diario",
    frase: (r) => {
      // En el orden en que pesan: encenderlo, la hora y a quien le llega. Los
      // destinatarios con su telefono se leen en el detalle.
      const c = r.cambios.find((x) => x.campo === "resumen diario");
      if (c && c.antes !== c.despues) {
        return c.despues === "true"
          ? "activo el resumen diario del asistente"
          : "desactivo el resumen diario del asistente";
      }
      const h = r.cambios.find((x) => x.campo === "hora");
      if (h && h.antes !== h.despues) {
        return `cambio la hora del resumen diario${deA(r, "hora")}`;
      }
      const d = r.cambios.find((x) => x.campo === "destinatarios");
      if (d && d.antes !== d.despues) return "cambio quien recibe el resumen diario";
      // La plantilla del negocio: cual era y cual es, con su cuenta, en el detalle.
      const p = r.cambios.find((x) => x.campo === "plantilla fuera de la ventana");
      if (p && p.antes !== p.despues) {
        return "cambio la plantilla con la que se pregunta si quieren el resumen diario";
      }
      // Una linea por numero al que se le marco o desmarco: a quien y su id se
      // leen en el detalle.
      const a = r.cambios.filter((x) => x.campo.startsWith("preguntar con plantilla a "));
      if (a.some((x) => x.antes !== x.despues)) {
        return "cambio a quien se le pregunta por plantilla si quiere el resumen diario";
      }
      return "guardo la configuracion del resumen diario";
    },
  },
  DAILY_SUMMARY_SOURCES_CHANGED: {
    etiqueta: "Cambio en la informacion del resumen diario",
    frase: (r) => {
      // Cuales eran y cuales son se leen en el detalle, con su clave.
      const f = r.cambios.find((x) => x.campo === "fuentes");
      if (f && f.antes !== f.despues) {
        return "cambio la informacion que puede usar el resumen diario";
      }
      return "guardo la informacion que puede usar el resumen diario";
    },
  },
  DAILY_SUMMARY_PRIORITY_CHANGED: {
    etiqueta: "Cambio en la prioridad del resumen diario",
    frase: (r) => {
      // El orden de antes y el de ahora se leen en el detalle, con su clave.
      const o = r.cambios.find((x) => x.campo === "orden");
      if (o && o.antes !== o.despues) {
        return "cambio el orden en que el resumen diario usa la informacion";
      }
      return "guardo el orden en que el resumen diario usa la informacion";
    },
  },
  // ---- Lo que hizo el envio del resumen diario ----
  // Lo firma el sistema ("El sistema envio..."). El detalle -dia, fuentes,
  // destinatarios, error- viene en el resumen y se lee en la ficha.
  DAILY_SUMMARY_GENERATED: {
    etiqueta: "Resumen diario generado",
    frase: () => "genero el resumen diario",
  },
  DAILY_SUMMARY_SENT: {
    etiqueta: "Resumen diario enviado",
    frase: () => "envio el resumen diario",
  },
  DAILY_SUMMARY_FAILED: {
    etiqueta: "Fallo en el resumen diario",
    frase: () => "no pudo enviar el resumen diario",
  },
  DAILY_SUMMARY_SKIPPED_NO_SOURCES: {
    etiqueta: "Resumen diario sin informacion",
    frase: () => "no envio el resumen diario: ninguna fuente elegida esta disponible",
  },
  DAILY_SUMMARY_SKIPPED_NO_RECIPIENTS: {
    etiqueta: "Resumen diario sin destinatarios",
    frase: () => "no envio el resumen diario: no hay destinatarios activos",
  },
  // Fuera de la ventana de 24 horas de WhatsApp: la plantilla que pregunta si
  // lo quiere. A quien y que plantilla vienen en el resumen.
  DAILY_SUMMARY_TEMPLATE_SENT: {
    etiqueta: "Resumen diario: plantilla enviada",
    frase: () => "pregunto por WhatsApp si quieren el resumen diario",
  },
  // No salio: WhatsApp la rechazo, o el negocio no tiene una que sirva (sin
  // elegir, de otra cuenta, borrada o sin aprobar). El motivo va en el detalle.
  DAILY_SUMMARY_TEMPLATE_FAILED: {
    etiqueta: "Resumen diario: plantilla no enviada",
    frase: () => "no pudo preguntar por WhatsApp si quieren el resumen diario",
  },
  // La respuesta a esa plantilla. Que contesto, el dia y la ejecucion vienen
  // en el resumen; que le llego lo cuenta despues un "Resumen diario enviado".
  DAILY_SUMMARY_CONFIRMATION_RECEIVED: {
    etiqueta: "Resumen diario: confirmado",
    frase: () => "recibio la confirmacion del resumen diario",
  },
  DAILY_SUMMARY_DECLINED: {
    etiqueta: "Resumen diario: no lo quisieron",
    frase: () => "anoto que no quieren el resumen diario",
  },
  DAILY_SUMMARY_REQUEST_EXPIRED: {
    etiqueta: "Resumen diario: pregunta vencida",
    frase: () => "dio por vencida la pregunta del resumen diario",
  },
  DAILY_SUMMARY_DELIVERY_FAILED: {
    etiqueta: "Resumen diario: no se pudo entregar",
    frase: () => "no pudo entregar el resumen diario que confirmaron",
  },
  // WhatsApp acepto la pregunta y despues Meta aviso que no la entrego (por
  // ejemplo el 130472, su experimento de marketing): nunca la vieron, no es que
  // no contestaran. El codigo y si se les vuelve a preguntar van en el detalle.
  DAILY_SUMMARY_QUESTION_UNDELIVERED: {
    etiqueta: "Resumen diario: pregunta no entregada",
    frase: () => "anoto que Meta no entrego la pregunta del resumen diario",
  },
  DAILY_SUMMARY_QUESTION_REOFFERED: {
    etiqueta: "Resumen diario: pregunta repetida",
    frase: () => "volvio a preguntar por mensaje normal si quieren el resumen diario",
  },
  // ---- Automatizacion de plantillas (Crea Patrimonio) ----
  TEMPLATE_AUTOMATION_SAVED: {
    etiqueta: "Seguimiento automatico: configuracion",
    frase: () => "guardo la configuracion del seguimiento automatico (queda apagado)",
  },
  TEMPLATE_AUTOMATION_ENABLED: {
    etiqueta: "Seguimiento automatico: encendido",
    frase: () => "encendio el seguimiento automatico",
  },
  TEMPLATE_AUTOMATION_DISABLED: {
    etiqueta: "Seguimiento automatico: apagado",
    frase: () => "apago el seguimiento automatico",
  },
  TEMPLATE_AUTOMATION_TEMPLATE_CHECKED: {
    etiqueta: "Seguimiento automatico: plantilla leida",
    frase: () => "leyo la plantilla del seguimiento en Meta",
  },
  TEMPLATE_AUTOMATION_TEMPLATE_CONFIRMED: {
    etiqueta: "Seguimiento automatico: plantilla confirmada",
    frase: () => "confirmo la plantilla del seguimiento tal como esta en Meta",
  },
  PERMISSION_QUESTION_VERSION_CREATED: {
    etiqueta: "Permiso de contacto: textos nuevos",
    frase: () => "guardo una version nueva de la pregunta de permiso",
  },
  CREA_PATRIMONIO_SIMULATION_RECORDED: {
    etiqueta: "Simulacion registrada",
    frase: () => "registro una simulacion de Crea Patrimonio",
  },
  TAG_ATTACHED_BY_SYSTEM: {
    etiqueta: "Etiqueta puesta por el sistema",
    frase: () => "puso la etiqueta reservada tras la simulacion",
  },
  RESERVED_TAG_REFUSED: {
    etiqueta: "Etiqueta reservada rechazada",
    frase: () => "no dejo que el agente pusiera la etiqueta reservada",
  },
  PERMISSION_QUESTION_SENT: {
    etiqueta: "Permiso de contacto: pregunta enviada",
    frase: () => "envio la pregunta de permiso con botones",
  },
  PERMISSION_QUESTION_NOT_SENT: {
    etiqueta: "Permiso de contacto: pregunta no enviada",
    frase: () => "no envio la pregunta de permiso",
  },
  PERMISSION_GRANTED: {
    etiqueta: "Permiso de contacto: concedido",
    frase: () => "registro el permiso concedido con el boton",
  },
  PERMISSION_DECLINED: {
    etiqueta: "Permiso de contacto: rechazado",
    frase: () => "registro que el contacto dijo que no",
  },
  PERMISSION_REVOKED: {
    etiqueta: "Permiso de contacto: revocado",
    frase: () => "revoco un permiso de contacto",
  },
  PERMISSION_QUESTION_CANCELLED: {
    etiqueta: "Permiso de contacto: pregunta cancelada",
    frase: () => "cancelo una pregunta de permiso pendiente",
  },
  PERMISSION_ANSWER_IGNORED: {
    etiqueta: "Permiso de contacto: pulsacion sin efecto",
    frase: () => "recibio una pulsacion que no cambia nada",
  },
  PERMISSION_EVIDENCE_REJECTED: {
    etiqueta: "Permiso de contacto: pulsacion rechazada",
    frase: () => "rechazo una pulsacion que no corresponde a su pregunta",
  },
  CONTACT_EXCLUSION_REGISTERED: {
    etiqueta: "Baja registrada",
    frase: () => "registro una baja de contacto",
  },
  CONTACT_EXCLUSION_SUSPECTED: {
    etiqueta: "Posible baja",
    frase: () => "detuvo lo automatico por una posible baja",
  },
  CONTACT_EXCLUSION_CONFIRMED: {
    etiqueta: "Baja confirmada",
    frase: () => "confirmo una baja de contacto",
  },
  CONTACT_EXCLUSION_DISMISSED: {
    etiqueta: "Posible baja descartada",
    frase: () => "descarto una posible baja",
  },
  CONTACT_EXCLUSION_REVOKED: {
    etiqueta: "Baja revocada",
    frase: () => "revoco una baja de contacto",
  },
  OPT_OUT_ACK_SENT: {
    etiqueta: "Acuse de baja enviado",
    frase: () => "envio el acuse literal de una baja",
  },
  OPT_OUT_ACK_FAILED: {
    etiqueta: "Acuse de baja no enviado",
    frase: () => "no pudo enviar el acuse de una baja",
  },
  PROVIDER_MARKETING_SIGNAL: {
    etiqueta: "Senal de marketing de Meta",
    frase: () => "recibio una senal de Meta sobre el marketing de un contacto",
  },
  OUTBOUND_BLOCKED: {
    etiqueta: "Mensaje no enviado por una baja",
    frase: () => "no dejo salir un mensaje por la politica de contacto",
  },
  OUTBOUND_WARNED: {
    etiqueta: "Mensaje enviado con aviso",
    frase: () => "dejo salir un mensaje con aviso de posible baja",
  },
  AUTOMATION_SEND_ACCEPTED: {
    etiqueta: "Seguimiento: aceptado por Meta",
    frase: () => "envio una plantilla del seguimiento automatico",
  },
  AUTOMATION_SEND_REJECTED: {
    etiqueta: "Seguimiento: rechazado por Meta",
    frase: () => "intento una plantilla del seguimiento y Meta la rechazo",
  },
  AUTOMATION_SEND_AMBIGUOUS: {
    etiqueta: "Seguimiento: sin confirmar",
    frase: () => "envio una plantilla del seguimiento sin confirmacion de Meta",
  },
  AUTOMATION_SEND_REVIEW: {
    etiqueta: "Seguimiento: para revision",
    frase: () => "dejo un envio del seguimiento para revision",
  },
  AUTOMATION_SEND_REVIEWED: {
    etiqueta: "Seguimiento: revisado",
    frase: () => "anoto la revision de un envio del seguimiento",
  },
  AUTOMATION_EXCLUSION_RACE: {
    etiqueta: "Seguimiento: baja con envio en curso",
    frase: () => "registro una baja que llego con un envio en curso",
  },
  TEMPLATE_CAMPAIGN_SETTINGS_SAVED: {
    etiqueta: "Campanas: ajustes guardados",
    frase: () => "cambio el horario, el ritmo o la periodicidad de las campanas",
  },
  TEMPLATE_CAMPAIGN_CREATED: {
    etiqueta: "Campana confirmada",
    frase: () => "confirmo una campana de plantillas",
  },
  TEMPLATE_CAMPAIGN_STARTED: {
    etiqueta: "Campana iniciada",
    frase: () => "empezo a enviar una campana de plantillas",
  },
  TEMPLATE_CAMPAIGN_PAUSED: {
    etiqueta: "Campana pausada",
    frase: () => "pauso una campana de plantillas",
  },
  TEMPLATE_CAMPAIGN_RESUMED: {
    etiqueta: "Campana reanudada",
    frase: () => "reanudo una campana de plantillas",
  },
  TEMPLATE_CAMPAIGN_CANCELLED: {
    etiqueta: "Campana cancelada",
    frase: () => "cancelo una campana de plantillas",
  },
  TEMPLATE_CAMPAIGN_COMPLETED: {
    etiqueta: "Campana terminada",
    frase: () => "termino una campana de plantillas",
  },
  TEMPLATE_CAMPAIGN_SEND_AMBIGUOUS: {
    etiqueta: "Campana: envio sin confirmar",
    frase: () => "envio un mensaje de campana sin confirmacion de Meta",
  },
  MAIL_SENDER_SETTINGS_CHANGED: {
    etiqueta: "Cambio en el correo del negocio",
    frase: () => "cambio con que correo escribe el negocio",
  },

  // ---- Quien puede hablar con el asistente interno ----
  // El numero viaja en el resumen y se pinta siempre: en la revocacion es lo
  // unico que queda, porque la fila ya no existe cuando alguien lee esto.
  ASSISTANT_TOOLS_CHANGED: {
    etiqueta: "Cambio en las herramientas del asistente",
    frase: (r) =>
      `cambio las herramientas del asistente:${sobre(r, "una herramienta")}`,
  },
  /*
    La otra mitad de la de arriba, y se escribe distinto a proposito.

    Las dos acaban quitandole una herramienta al asistente, pero una la decide
    el dueno desde sus Ajustes y esta la decide mezzi desde la ficha del
    negocio. Con la misma frase, un dueno que ve desaparecer "leer el correo"
    no sabria si se la apago alguien de su equipo o si dejaron de habilitarsela,
    que es lo primero que va a preguntar. Por eso dice "habilito" y nombra a
    mezzi: la fila ya lo firma como soporte, pero la frase tambien tiene que
    poder leerse sola.
  */
  ASSISTANT_TOOLS_ALLOWED_CHANGED: {
    etiqueta: "Herramientas habilitadas por fuldu",
    frase: (r) =>
      `cambio que herramientas tiene habilitadas el asistente:${sobre(
        r,
        "una herramienta",
      )}`,
  },
  /*
    Las herramientas de los agentes de CLIENTES de este negocio (gobierno de
    herramientas, fase 3), que no son las del asistente de arriba. Las decide
    solo mezzi desde la ficha del negocio. El resumen trae
    "clave (Etiqueta): habilitada -> deshabilitada; origen ...": el primer
    cambio es la herramienta.
  */
  AGENT_TOOLS_BUSINESS_CHANGED: {
    etiqueta: "Herramientas de agentes cambiadas por fuldu",
    frase: (r) =>
      `cambio la disponibilidad de ${r.cambios[0]?.campo ?? "una herramienta"} para los agentes de clientes${deA(r)}`,
  },
  AGENT_TOOLS_INHERITANCE_PREPARED: {
    etiqueta: "Herencia de herramientas de agentes preparada",
    frase: () => "preparo la herencia de las herramientas historicas de los agentes de clientes",
  },
  /*
    Las herramientas de CADA agente (fase 4). El resumen trae
    "agente 'Ana'; clave (Etiqueta): sin asignar -> asignada; origen ...": el
    prefijo es el agente y el primer cambio la herramienta.
  */
  AGENT_TOOL_ASSIGNED: {
    etiqueta: "Herramienta asignada a un agente",
    frase: (r) => `le asigno ${r.cambios[0]?.campo ?? "una herramienta"} al${sobre(r, " agente")}`,
  },
  AGENT_TOOL_REMOVED: {
    etiqueta: "Herramienta retirada de un agente",
    frase: (r) => `le retiro ${r.cambios[0]?.campo ?? "una herramienta"} al${sobre(r, " agente")}`,
  },
  AGENT_TOOL_REVIEWED: {
    etiqueta: "Herramienta heredada revisada",
    frase: (r) => `reviso y conservo ${r.cambios[0]?.campo ?? "una herramienta heredada"} del${sobre(r, " agente")}`,
  },
  AGENT_TOOLS_INHERITED: {
    etiqueta: "Herencia de herramientas de un agente",
    frase: (r) => `preparo la herencia de herramientas del${sobre(r, " agente")}`,
  },
  // Gobierno de herramientas, fase 5. El resumen del cambio de modo es
  // "modo de gobierno de herramientas: LEGADO -> SOMBRA" (con la muestra al pasar
  // a GOBERNADO); los de excepciones empiezan por el agente, como los de la fase 4.
  AGENT_TOOLS_MODE_CHANGED: {
    etiqueta: "Modo de gobierno de herramientas cambiado",
    frase: (r) => `cambio el modo de gobierno de las herramientas de los agentes:${sobre(r, " del negocio")}`,
  },
  AGENT_TOOL_MODULE_EXCEPTION_APPROVED: {
    etiqueta: "Excepcion de modulo aprobada",
    frase: (r) => `aprobo conservar una herramienta heredada sin su modulo en el${sobre(r, " agente")}`,
  },
  AGENT_TOOL_MODULE_EXCEPTION_REVOKED: {
    etiqueta: "Excepcion de modulo retirada",
    frase: (r) => `quito la excepcion de modulo de una herramienta del${sobre(r, " agente")}`,
  },
  AGENT_TOOLS_SHADOW_ACKNOWLEDGED: {
    etiqueta: "Diferencias de la sombra reconocidas",
    frase: (r) => `reconocio diferencias de la sombra:${sobre(r, " del negocio")}`,
  },
  AGENT_TOOLS_PREPARATION_COMPLETED: {
    etiqueta: "Preparacion de la herencia completa",
    frase: (r) => `completo la preparacion de la herencia de herramientas:${sobre(r, " del negocio")}`,
  },
  AGENT_TOOLS_AGENT_REGISTERED_AS_NEW: {
    etiqueta: "Agente sin marca registrado como nuevo",
    frase: (r) => `registro como nuevo al${sobre(r, " agente")}`,
  },
  ASSISTANT_CHANNEL_AUTHORIZED: {
    etiqueta: "Numero autorizado en el asistente",
    frase: (r) =>
      `autorizo a hablar con el asistente:${sobre(r, "un numero de WhatsApp")}`,
  },
  ASSISTANT_CHANNEL_SUSPENDED: {
    etiqueta: "Numero suspendido en el asistente",
    frase: (r) =>
      `suspendio el asistente para:${sobre(r, "un numero de WhatsApp")}`,
  },
  ASSISTANT_CHANNEL_REACTIVATED: {
    etiqueta: "Numero reactivado en el asistente",
    frase: (r) =>
      `volvio a dejar hablar con el asistente a:${sobre(r, "un numero de WhatsApp")}`,
  },
  ASSISTANT_CHANNEL_REVOKED: {
    etiqueta: "Numero retirado del asistente",
    frase: (r) =>
      `le quito el acceso al asistente a:${sobre(r, "un numero de WhatsApp")}`,
  },
  PROFESIOGRAMAS_PHONE_AUTHORIZED: {
    etiqueta: "Celular autorizado en profesiogramas",
    frase: (r) => `dejo consultar profesiogramas por WhatsApp a:${sobre(r, "un celular")}`,
  },
  PROFESIOGRAMAS_PHONE_REVOKED: {
    etiqueta: "Celular retirado de profesiogramas",
    frase: (r) => `le quito la consulta de profesiogramas por WhatsApp a:${sobre(r, "un celular")}`,
  },

  // ---- Canales e integraciones ----
  CHANNEL_CONNECTED: {
    etiqueta: "Canal conectado",
    frase: (r) => `conecto un canal:${sobre(r, "una bandeja nueva")}`,
  },
  CHANNEL_RECONNECTED: {
    etiqueta: "Canal reconectado",
    frase: (r) => `reconecto un canal:${sobre(r, "una bandeja que ya existia")}`,
  },
  CHANNEL_DISCONNECTED: {
    etiqueta: "Canal desconectado",
    frase: (r) => `desconecto un canal:${sobre(r, "una bandeja")}`,
  },
  INTEGRATION_CONNECTED: {
    etiqueta: "Integracion conectada",
    frase: (r) => `conecto una integracion:${sobre(r, "una herramienta externa")}`,
  },
  INTEGRATION_DISCONNECTED: {
    etiqueta: "Integracion desconectada",
    frase: (r) => `desconecto una integracion:${sobre(r, "una herramienta externa")}`,
  },
  INTEGRATION_TARGET_CHANGED: {
    etiqueta: "Cambio de calendario o carpeta",
    frase: (r) =>
      `cambio sobre que trabaja una integracion${deA(r)}`,
  },
  INTEGRATION_TOKEN_REJECTED: {
    etiqueta: "Credencial rechazada",
    frase: (r) =>
      r.prefijo
        ? `detecto que una integracion dejo de funcionar: ${r.prefijo}`
        : "detecto que una integracion dejo de aceptar su credencial",
  },

  // ---- Conversaciones ----
  CONVERSATION_DELETED: {
    etiqueta: "Conversacion eliminada",
    frase: (r) => `elimino una conversacion:${sobre(r, "un chat")}`,
  },
  CONVERSATION_MESSAGES_CLEARED: {
    etiqueta: "Historial de la conversacion vaciado",
    frase: (r) => `vacio el historial de una conversacion:${sobre(r, "un chat")}`,
  },
  INSTAGRAM_COMMENT_AUTO_REPLIED: {
    etiqueta: "Respuesta automatica en Instagram",
    frase: (r) => r.prefijo ?? "contesto automaticamente un comentario de Instagram",
  },
  CONVERSATION_CLOSED: {
    etiqueta: "Conversacion cerrada",
    frase: (r) => `cerro una conversacion${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  CONVERSATION_AGENT_TOGGLED: {
    etiqueta: "Agente encendido o apagado en un chat",
    frase: (r) => `${r.prefijo ?? "cambio el agente en una conversacion"}`,
  },
  CONVERSATION_REASSIGNED: {
    etiqueta: "Conversacion reasignada",
    frase: (r) => {
      const c = r.cambios.find((x) => x.campo === "asesor");
      if (c && c.despues === "(vacio)") return "solto una conversacion y la dejo sin asesor";
      return "asigno una conversacion a un asesor";
    },
  },

  // ---- Agentes y conocimiento ----
  AGENT_ENABLED: {
    etiqueta: "Agente encendido",
    frase: (r) => `encendio el${sobre(r, " agente")}`,
  },
  AGENT_DISABLED: {
    etiqueta: "Agente apagado",
    frase: (r) => `apago el${sobre(r, " agente")}`,
  },
  AGENT_PROMPT_CHANGED: {
    etiqueta: "Cambio en el manual del agente",
    frase: (r) => `cambio el manual del${sobre(r, " agente")}`,
  },
  AGENT_FOLLOW_UPS_CHANGED: {
    etiqueta: "Cambio en los seguimientos del agente",
    frase: (r) => `cambio los seguimientos automaticos del${sobre(r, " agente")}`,
  },
  AGENT_DATA_FIELDS_CHANGED: {
    etiqueta: "Cambio en los datos que recopila el agente",
    frase: (r) => `cambio los datos que recopila el${sobre(r, " agente")}`,
  },
  AGENT_DELETED: {
    etiqueta: "Agente eliminado",
    frase: (r) => `${r.prefijo ?? "elimino un agente"}`,
  },
  KNOWLEDGE_DOCUMENT_UPLOADED: {
    etiqueta: "Documento anadido al conocimiento",
    frase: (r) => `anadio al conocimiento:${sobre(r, "un documento")}`,
  },
  KNOWLEDGE_DOCUMENT_DELETED: {
    etiqueta: "Documento eliminado del conocimiento",
    frase: (r) => `quito un documento del conocimiento${r.prefijo ? `: ${r.prefijo}` : ""}`,
  },

  // ---- PQRS ----
  PQRS_EMAIL_ROUTING_CHANGED: {
    etiqueta: "Cambio en el reparto de PQRS",
    frase: () => "cambio a que areas llegan los casos de PQRS",
  },
  PQRS_STATUS_CHANGED: {
    etiqueta: "Cambio de estado de un caso",
    frase: (r) => `cambio el estado del${sobre(r, " caso")},${deA(r, "estado")}`,
  },
  PQRS_CLOSED: {
    etiqueta: "Caso cerrado",
    frase: (r) => `cerro el${sobre(r, " caso")}`,
  },
  PQRS_NOTIFICATION_RESENT: {
    etiqueta: "Correo de un caso reenviado",
    frase: (r) => `reenvio al area el correo del${sobre(r, " caso")}`,
  },
  PQRS_DELETED: {
    etiqueta: "Caso eliminado",
    frase: (r) => `${r.prefijo ?? "elimino un caso de PQRS"}`,
  },
  PERSONAL_DATA_ACCESSED: {
    etiqueta: "Consulta de datos personales",
    frase: (r) =>
      `consulto documentos personales de un caso${r.prefijo ? `: ${r.prefijo}` : ""}`,
  },

  // ---- Vacantes ----
  VACANCY_CREATED: {
    etiqueta: "Vacante creada",
    frase: (r) => `creo la vacante${sobre(r, " de un puesto")}`,
  },
  VACANCY_UPDATED: {
    etiqueta: "Vacante modificada",
    frase: (r) => `modifico una vacante${deA(r)}`,
  },
  VACANCY_DELETED: {
    etiqueta: "Vacante eliminada",
    frase: (r) => `${r.prefijo ?? "elimino una vacante"}`,
  },

  // ---- Flota ----
  FLEET_VEHICLE_CREATED: {
    etiqueta: "Vehiculo agregado",
    frase: (r) => `agrego el vehiculo${sobre(r, " de la flota")}`,
  },
  FLEET_VEHICLE_UPDATED: {
    etiqueta: "Vehiculo modificado",
    frase: (r) => `modifico el vehiculo${sobre(r, " de la flota")}`,
  },
  FLEET_DRIVER_CREATED: {
    etiqueta: "Conductor agregado",
    frase: (r) => `agrego al conductor${sobre(r, " de la flota")}`,
  },
  FLEET_DRIVER_UPDATED: {
    etiqueta: "Conductor modificado",
    frase: (r) => `modifico al conductor${sobre(r, " de la flota")}`,
  },
  FLEET_DOCUMENT_ADDED: {
    etiqueta: "Documento de flota agregado",
    frase: (r) => `agrego el documento${sobre(r, " de la flota")}`,
  },
  FLEET_DOCUMENT_REMOVED: {
    etiqueta: "Documento de flota quitado",
    frase: (r) => `quito el documento${sobre(r, " de la flota")}`,
  },
  FLEET_DOCUMENT_UPDATED: {
    etiqueta: "Documento de flota corregido",
    frase: (r) => `corrigio el documento${sobre(r, " de la flota")}`,
  },
  FLEET_DRIVER_ASSIGNED: {
    etiqueta: "Conductor asignado",
    frase: (r) => `asigno el vehiculo${sobre(r, " a un conductor")}`,
  },
  FLEET_DRIVER_UNASSIGNED: {
    etiqueta: "Asignacion finalizada",
    frase: (r) => `finalizo la asignacion${sobre(r, " de un conductor")}`,
  },
  FLEET_MAINTENANCE_ADDED: {
    etiqueta: "Mantenimiento registrado",
    frase: (r) => `registro el mantenimiento${sobre(r, " de un vehiculo")}`,
  },
  FLEET_MAINTENANCE_UPDATED: {
    etiqueta: "Mantenimiento corregido",
    frase: (r) => `corrigio el mantenimiento${sobre(r, " de un vehiculo")}`,
  },
  FLEET_DEVICE_UPDATED: {
    etiqueta: "GPS o combustible cambiado",
    frase: (r) => `cambio los datos de${sobre(r, "l GPS o el combustible de un vehiculo")}`,
  },
  FLEET_INSPECTION_ADDED: {
    etiqueta: "Preoperacional hecho",
    frase: (r) => `registro el${sobre(r, " preoperacional de un vehiculo")}`,
  },
  FLEET_INSPECTION_LINK_CREATED: {
    etiqueta: "Enlace de preoperacional creado",
    frase: (r) => `creo un enlace de preoperacional${sobre(r, " para un tercero")}`,
  },
  FLEET_INSPECTION_LINK_REMOVED: {
    etiqueta: "Enlace de preoperacional anulado",
    frase: (r) => `anulo un enlace de preoperacional${sobre(r, " para un tercero")}`,
  },
  FLEET_CATALOG_CHANGED: {
    etiqueta: "Lista de flota cambiada",
    frase: (r) => `cambio en las listas de flota${sobre(r, " un elemento")}`,
  },
  FLEET_CUSTOMER_CREATED: {
    etiqueta: "Cliente de transporte creado",
    frase: (r) => `creo el cliente de transporte${r.prefijo ? ` ${r.prefijo}` : ""}`,
  },
  FLEET_CUSTOMER_UPDATED: {
    etiqueta: "Cliente de transporte cambiado",
    frase: (r) => `cambio el cliente de transporte${r.prefijo ? ` ${r.prefijo}` : ""}`,
  },
  FLEET_CONTRACT_CREATED: {
    etiqueta: "Contrato de transporte creado",
    frase: (r) => `creo el ${r.prefijo ?? "contrato de transporte"}`,
  },
  FLEET_CONTRACT_UPDATED: {
    etiqueta: "Contrato de transporte cambiado",
    frase: (r) => `cambio el ${r.prefijo ?? "contrato de transporte"}`,
  },
  FLEET_CONTRACT_VEHICLE_ADDED: {
    etiqueta: "Vehiculo puesto en un contrato",
    frase: (r) => `puso ${r.prefijo ?? "un vehiculo en un contrato"}`,
  },
  FLEET_CONTRACT_VEHICLE_REMOVED: {
    etiqueta: "Vehiculo quitado de un contrato",
    frase: (r) => `quito ${r.prefijo ?? "un vehiculo de un contrato"}`,
  },
  FLEET_REQUIREMENT_CHANGED: {
    etiqueta: "Requisito de servicio guardado",
    frase: (r) => `guardo un requisito de servicio${r.prefijo ? ` de ${r.prefijo}` : ""}`,
  },
  FLEET_REQUIREMENT_REMOVED: {
    etiqueta: "Requisito de servicio quitado",
    frase: (r) => `quito un requisito de servicio${r.prefijo ? ` de ${r.prefijo}` : ""}`,
  },
  FLEET_SERVICE_PLANNED: {
    etiqueta: "Servicio programado",
    frase: (r) => `programo el servicio${r.prefijo ? ` ${r.prefijo}` : ""}`,
  },
  FLEET_SERVICE_UPDATED: {
    etiqueta: "Servicio cambiado",
    frase: (r) => `cambio el servicio${r.prefijo ? ` ${r.prefijo}` : ""}`,
  },
  FLEET_SERVICE_CANCELLED: {
    etiqueta: "Servicio cancelado",
    frase: (r) => `cancelo el servicio${r.prefijo ? ` ${r.prefijo}` : ""}`,
  },
  FLEET_SERVICE_STARTED: {
    etiqueta: "Servicio iniciado",
    frase: (r) => `inicio el servicio${r.prefijo ? ` ${r.prefijo}` : ""}`,
  },
  FLEET_SERVICE_COMPLETED: {
    etiqueta: "Servicio finalizado",
    frase: (r) => `finalizo el servicio${r.prefijo ? ` ${r.prefijo}` : ""}`,
  },
  FLEET_SERVICE_OVERRIDDEN: {
    etiqueta: "Asignado sin cumplir un requisito",
    frase: (r) => `asigno un servicio sin cumplir todo${sobre(r, "")}`,
  },
  FLEET_MONTHLY_CREATED: {
    etiqueta: "Asignacion mensual creada",
    frase: (r) => `asigno por todo el mes ${r.prefijo ?? "un vehiculo"}`,
  },
  FLEET_MONTHLY_UPDATED: {
    etiqueta: "Asignacion mensual cambiada",
    frase: (r) => `cambio la asignacion mensual${r.prefijo ? ` de ${r.prefijo}` : ""}`,
  },
  FLEET_MONTHLY_REMOVED: {
    etiqueta: "Asignacion mensual quitada",
    frase: (r) => `quito la asignacion mensual${r.prefijo ? ` de ${r.prefijo}` : ""}`,
  },
  FLEET_MAINTENANCE_REMOVED: {
    etiqueta: "Mantenimiento quitado",
    frase: (r) => `quito el mantenimiento${sobre(r, " de un vehiculo")}`,
  },

  // ---- Pedidos ----
  ORDER_CREATED: {
    etiqueta: "Pedido creado",
    frase: (r) => (r.prefijo ? `recibio el pedido ${r.prefijo}` : "recibio un pedido"),
  },
  ORDER_PAID: {
    etiqueta: "Pedido pagado",
    frase: (r) => (r.prefijo ? `confirmo el pago del pedido ${r.prefijo}` : "confirmo el pago de un pedido"),
  },
  ORDER_STATUS_CHANGED: {
    etiqueta: "Pedido actualizado",
    frase: (r) => (r.prefijo ? `cambio el pedido ${r.prefijo}` : "cambio el estado de un pedido"),
  },
  ORDER_SHORTFALL_RESOLVED: {
    etiqueta: "Faltante de pedido regularizado",
    frase: (r) =>
      r.prefijo ? `regularizo el faltante del pedido ${r.prefijo}` : "regularizo el faltante de un pedido",
  },
  ORDER_CUSTOMER_LINKED: {
    etiqueta: "Pedido vinculado a un cliente",
    frase: (r) =>
      r.prefijo ? `vinculo el pedido ${r.prefijo} a un cliente registrado` : "vinculo un pedido a un cliente registrado",
  },
  ORDER_PAYMENT_PROOF_REJECTED: {
    etiqueta: "Comprobante de pago rechazado",
    frase: (r) =>
      r.prefijo ? `rechazo el comprobante de pago del pedido ${r.prefijo}` : "rechazo un comprobante de pago",
  },
  SHIPPING_RATES_CHANGED: {
    etiqueta: "Tarifas de envio",
    frase: () => "cambio las tarifas de envio",
  },

  // ---- Sedes ----
  BRANCH_CREATED: {
    etiqueta: "Sede creada",
    frase: (r) => (r.prefijo ? `creo la sede ${r.prefijo}` : "creo una sede"),
  },
  BRANCH_UPDATED: {
    etiqueta: "Sede modificada",
    frase: (r) => (r.prefijo ? `modifico la sede ${r.prefijo}` : "modifico una sede"),
  },
  BRANCH_DELETED: {
    etiqueta: "Sede eliminada",
    frase: (r) => `${r.prefijo ?? "elimino una sede"}`,
  },
  BRANCHES_IMPORTED: {
    etiqueta: "Sedes importadas",
    frase: (r) => `${r.prefijo ?? "importo sedes desde un archivo"}`,
  },

  // ---- Agenda ----
  APPOINTMENT_CREATED: {
    etiqueta: "Cita agendada",
    frase: (r) => `agendo una cita${r.prefijo ? `: ${r.prefijo}` : ""}`,
  },
  APPOINTMENT_RESCHEDULED: {
    etiqueta: "Cita reprogramada",
    frase: (r) => {
      const c = r.cambios.find((x) => x.campo === "inicio");
      if (!c) return "movio una cita de hora";
      return `movio una cita de ${fechaCorta(c.antes)} a ${fechaCorta(c.despues)}`;
    },
  },
  APPOINTMENT_CANCELLED: {
    etiqueta: "Cita cancelada",
    frase: (r) => `${r.prefijo ?? "cancelo una cita"}`,
  },

  // ---- Reservas ----
  RESERVATION_CREATED: {
    etiqueta: "Reserva creada",
    frase: (r) => `registro una reserva${r.prefijo ? `: ${r.prefijo}` : ""}`,
  },
  RESERVATION_CANCELLED: {
    etiqueta: "Reserva cancelada",
    frase: (r) => `${r.prefijo ?? "cancelo una reserva"}`,
  },
  RESERVATION_NO_SHOW: {
    etiqueta: "Reserva: no asistio",
    frase: (r) => `${r.prefijo ?? "marco que no asistieron a una reserva"}`,
  },
  RESERVATION_ARRIVED: {
    etiqueta: "Reserva: llegaron",
    frase: (r) => `${r.prefijo ?? "marco que llegaron a una reserva"}`,
  },
  RESERVATION_REOPENED: {
    etiqueta: "Reserva reabierta",
    frase: (r) => `${r.prefijo ?? "volvio a poner en pie una reserva"}`,
  },
  RESERVATION_UPDATED: {
    etiqueta: "Reserva modificada",
    frase: (r) => `modifico una reserva${r.prefijo ? `: ${r.prefijo}` : ""}`,
  },
  RESERVATION_FORM_CHANGED: {
    etiqueta: "Formulario de reservas",
    frase: (r) => `${r.prefijo ?? "cambio el formulario de Google de reservas"}`,
  },

  // ---- Catalogo ----
  PRODUCT_CREATED: {
    etiqueta: "Producto creado",
    frase: (r) => `creo el producto${sobre(r, "")}`,
  },
  PRODUCT_UPDATED: {
    etiqueta: "Producto modificado",
    frase: (r) => `modifico un producto${deA(r, "producto")}`,
  },
  PRODUCT_PUBLISHED: {
    etiqueta: "Producto publicado",
    frase: (r) => `publico el producto${sobre(r, "")}`,
  },
  PRODUCT_UNPUBLISHED: {
    etiqueta: "Producto despublicado",
    frase: (r) => `despublico el producto${sobre(r, "")}`,
  },
  PRODUCT_DELETED: {
    etiqueta: "Producto eliminado",
    frase: (r) => `${r.prefijo ?? "elimino un producto"}`,
  },
  PRODUCT_VARIANTS_GROUPED: {
    etiqueta: "Variantes de productos",
    frase: (r) => `agrupo ${r.prefijo ?? "variantes del mismo producto"}`,
  },
  CATALOG_CSV_IMPORTED: {
    etiqueta: "Carga masiva del catalogo",
    frase: (r) => `cargo productos desde un archivo${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  CATALOG_LUCIA_SYNCED: {
    etiqueta: "Catalogo desde Lucia",
    frase: (r) => `sincronizo el catalogo con Lucia${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  CATALOG_STOCK_IMPORTED: {
    etiqueta: "Stock desde Excel",
    frase: (r) => `cargo el stock desde el Excel de inventario${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  DISPATCH_RULES_CHANGED: {
    etiqueta: "Reglas de despacho",
    frase: (r) => `cambio las reglas de despacho${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  DISPATCH_ALLOCATION_CHANGED: {
    etiqueta: "Asignacion de inventario",
    frase: (r) => `cambio la asignacion de inventario de un pedido${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  DISPATCH_STATUS_CHANGED: {
    etiqueta: "Preparacion y despacho",
    frase: (r) => `cambio la preparacion o el despacho de un pedido${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  LUCIA_LOCATION_LINKS_CHANGED: {
    etiqueta: "Sucursales de Lucia",
    frase: (r) => `vinculo ubicaciones con sucursales de Lucia${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  INVENTORY_SETTINGS_CHANGED: {
    etiqueta: "Ajustes del inventario",
    frase: (r) => `cambio los ajustes del inventario${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  STOCK_LOCATIONS_ENABLED: {
    etiqueta: "Inventario por ubicaciones",
    frase: (r) => `empezo a llevar el stock por ubicacion${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  STOCK_LOCATION_CHANGED: {
    etiqueta: "Ubicacion de inventario",
    frase: (r) => `cambio una ubicacion de inventario${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  INVENTORY_TRANSFERRED: {
    etiqueta: "Traslado de inventario",
    frase: (r) => `traslado mercancia${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  INVENTORY_IMPORTED: {
    etiqueta: "Existencias desde Excel",
    frase: (r) => `importo existencias desde Excel${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  INVENTORY_IMPORT_REVERTED: {
    etiqueta: "Importacion revertida",
    frase: (r) => `revirtio una importacion de existencias${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  STOCK_LIMITS_CHANGED: {
    etiqueta: "Minimos y maximos de inventario",
    frase: () => "cambio los minimos y maximos de inventario",
  },
  // Abastecimiento: el backend manda en el resumen la sede, el dia y lo que cambio.
  SUPPLY_ORDER_SENT: {
    etiqueta: "Pedido de abastecimiento enviado",
    frase: (r) => `envio el ${r.prefijo ?? "pedido de abastecimiento de una sede"}`,
  },
  SUPPLY_ORDER_DECIDED: {
    etiqueta: "Pedido de abastecimiento decidido",
    frase: (r) => r.prefijo ?? "aprobo o devolvio un pedido de abastecimiento",
  },
  SUPPLY_ORDER_DISPATCHED: {
    etiqueta: "Pedido de abastecimiento despachado",
    frase: (r) => r.prefijo ?? "registro el despacho de un pedido de abastecimiento",
  },
  SUPPLY_TRANSFER_DOCUMENT_UPLOADED: {
    etiqueta: "Documento del traslado",
    frase: (r) => r.prefijo ?? "subio un documento de un traslado",
  },
  SUPPLY_TRANSFER_SENT: {
    etiqueta: "Traslado enviado",
    frase: (r) => r.prefijo ?? "envio el traslado de un pedido",
  },
  SUPPLY_SEDE_ASSIGNED: {
    etiqueta: "Sede asignada en abastecimiento",
    frase: (r) => r.prefijo ?? "cambio la sede de un usuario en abastecimiento",
  },
  SUPPLY_SETTINGS_CHANGED: {
    etiqueta: "Ajustes de abastecimiento",
    frase: (r) => r.prefijo ?? "cambio los ajustes de abastecimiento",
  },
  SUPPLY_SUPPLIER_SAVED: {
    etiqueta: "Proveedor de abastecimiento",
    frase: (r) => r.prefijo ?? "creo o cambio un proveedor",
  },
  SUPPLY_RECEPTION_CREATED: {
    etiqueta: "Factura de proveedor subida",
    frase: (r) => r.prefijo ?? "subio la factura de un proveedor",
  },
  SUPPLY_RECEPTION_CORRECTED: {
    etiqueta: "Recepción de proveedor corregida",
    frase: (r) => r.prefijo ?? "corrigio lo leido de la factura de un proveedor",
  },
  SUPPLY_RECEPTION_RECEIVED: {
    etiqueta: "Proveedor recibido",
    frase: (r) => r.prefijo ?? "recibio la factura de un proveedor",
  },
  SUPPLY_RECEPTION_VOIDED: {
    etiqueta: "Recepción de proveedor anulada",
    frase: (r) => r.prefijo ?? "anulo una recepcion de proveedor",
  },
  SUPPLY_RECEPTION_REGISTERED: {
    etiqueta: "Compra a proveedor registrada en el POS",
    frase: (r) => r.prefijo ?? "registro en el POS la compra a un proveedor",
  },
  // El campo ya nombra que cambio: "marca Kaba" o "prioridad de SKU-1 Labial".
  BRAND_PRIORITY_CHANGED: {
    etiqueta: "Prioridad de marca",
    frase: (r) =>
      r.cambios[0] ? `cambio la prioridad de la ${r.cambios[0].campo}${deA(r)}` : "cambio la prioridad de una marca",
  },
  PRODUCT_PRIORITY_CHANGED: {
    etiqueta: "Prioridad de producto",
    frase: (r) => (r.cambios[0] ? `cambio la ${r.cambios[0].campo}${deA(r)}` : "cambio la prioridad de un producto"),
  },
  // Tienda > Promociones (V270): el resumen ya dice cual y que cambio, en una frase.
  PROMOTION_CHANGED: {
    etiqueta: "Promocion",
    frase: (r) => (r.prefijo ? `cambio la ${r.prefijo}` : "cambio una promocion"),
  },
  COMMERCIAL_CONDITION_CHANGED: {
    etiqueta: "Condicion comercial",
    frase: () => "cambio una condicion comercial",
  },

  // ---- El propio registro ----
  //
  // El backend manda en el resumen que fuentes se llevo, cuantos eventos y con
  // que filtro, en una sola frase. Se pinta tal cual entre parentesis: partirla
  // en cambios "antes -> despues" no tendria sentido aqui, porque una descarga
  // no cambia nada; solo se lleva una copia.
  AUDIT_LOG_EXPORTED: {
    etiqueta: "Descarga del registro",
    frase: (r) => `descargo el registro${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },

  // ---- Soporte tecnico ----
  //
  // Es el unico modulo donde la mitad de los hechos los produce alguien de
  // fuera del negocio. Por eso las frases nombran lo que paso y no quien lo
  // hizo: el sujeto lo pone la fila, y ahi soporte ya sale marcado como tal.
  SUPPORT_REQUESTED: {
    etiqueta: "Solicitud de soporte",
    frase: () => "pidio soporte tecnico",
  },
  SUPPORT_SCHEDULED: {
    etiqueta: "Soporte agendado",
    frase: () => "agendo el mantenimiento",
  },
  SUPPORT_RESCHEDULED: {
    etiqueta: "Soporte reprogramado",
    frase: (r) => {
      const c = r.cambios.find((x) => x.campo === "fecha");
      return c
        ? `movio el mantenimiento de ${c.antes} a ${c.despues}`
        : "movio el mantenimiento";
    },
  },
  SUPPORT_APPOINTMENT_CANCELLED: {
    etiqueta: "Soporte cancelado",
    frase: () => "cancelo la cita de mantenimiento",
  },

  /*
    Las tres de la sesion son las mas importantes de esta pantalla para el
    cliente: son las unicas que dicen que alguien de fuera estuvo dentro de su
    cuenta. La frase de entrar arrastra el motivo, que es lo que le explica por
    que; las otras dos no lo necesitan porque ya se sabe de que sesion se habla.

    Se dice "entro a la cuenta" y no "abrio una sesion": lo segundo es como lo
    llamamos nosotros, y lo primero es lo que paso.
  */
  SUPPORT_SESSION_STARTED: {
    etiqueta: "Soporte entro",
    frase: (r) => `entro a la cuenta${r.prefijo ? ` (${r.prefijo})` : ""}`,
  },
  SUPPORT_SESSION_ENDED: {
    etiqueta: "Soporte salio",
    frase: () => "salio de la cuenta",
  },
  SUPPORT_SESSION_EXPIRED: {
    etiqueta: "Sesion de soporte vencida",
    frase: () => "se quedo sin tiempo y su sesion se cerro sola",
  },

  /*
    La unica fila de la bitacora que cuenta algo que NO paso.

    La frase lo dice en pasado y sin dramatismo -"intento X y no pudo"- porque
    eso es exactamente lo que ocurrio: el limite hizo su trabajo. Escribirla
    como una alarma haria que el dueno leyera un ataque donde hubo un boton mal
    puesto.
  */
  /*
    El permiso para leer las conversaciones.

    Las frases dicen QUIEN hizo cada cosa sin nombrarlo -el sujeto lo pone la
    fila- y sobre todo distinguen pedir de obtener: son los dos hechos que el
    dueno tiene que poder separar al leer su registro seis meses despues.
  */
  SUPPORT_CONVERSATION_ACCESS_REQUESTED: {
    etiqueta: "Soporte pidio los chats",
    frase: (r) =>
      r.prefijo
        ? `pidio permiso para ver las conversaciones (${r.prefijo})`
        : "pidio permiso para ver las conversaciones",
  },
  SUPPORT_CONVERSATION_ACCESS_GRANTED: {
    etiqueta: "Chats autorizados",
    frase: () => "autorizo a soporte a ver las conversaciones",
  },
  SUPPORT_CONVERSATION_ACCESS_REVOKED: {
    etiqueta: "Chats retirados",
    frase: (r) => r.prefijo ?? "retiro el acceso a las conversaciones",
  },
  SUPPORT_CONVERSATION_ACCESS_EXPIRED: {
    etiqueta: "Permiso de chats vencido",
    frase: () => "se quedo sin permiso para ver las conversaciones",
  },
  SUPPORT_SESSION_BLOCKED: {
    etiqueta: "Soporte frenado",
    frase: (r) =>
      r.prefijo
        ? `intento algo que su sesion no permitia (${r.prefijo}) y no pudo`
        : "intento algo que su sesion no permitia y no pudo",
  },
};

/**
 * Como se llama una accion cuando el backend manda una que esta pantalla
 * todavia no conoce.
 *
 * Pasa cuando el backend se despliega antes que el frontend. Se prefiere una
 * fila fea a una fila que falta: la bitacora es un registro y esconder un
 * evento porque no sabemos como llamarlo seria justo lo contrario.
 */
function desconocida(action: string): Accion {
  return {
    etiqueta: action.toLowerCase().replaceAll("_", " "),
    frase: (r) => `hizo un cambio (${action.toLowerCase().replaceAll("_", " ")})${
      r.prefijo ? `: ${r.prefijo}` : ""
    }`,
  };
}

export function etiquetaDeAccion(action: string): string {
  return (ACCION[action] ?? desconocida(action)).etiqueta;
}

/**
 * Las acciones del desplegable, acotadas al modulo elegido.
 *
 * El catalogo viene del backend con la primera pagina: alli es donde vive la
 * clasificacion (AuditModule), y traerla es lo que evita mantener aqui una
 * copia de la lista que se quedaria vieja al anadir una accion.
 */
export function accionesDelModulo(
  catalogo: readonly { action: string; module: AuditModule }[],
  modulo: AuditModule | null,
): { action: string; etiqueta: string }[] {
  return catalogo
    .filter((a) => !modulo || a.module === modulo)
    .map((a) => ({ action: a.action, etiqueta: etiquetaDeAccion(a.action) }))
    .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"));
}

// ------------------------------------------------------------------ actores

/**
 * Como se nombra a quien hizo la accion.
 *
 * "El agente" y "El sistema" y no AGENTE o SYSTEM: el dueno no tiene por que
 * saber que hay un enum debajo. Y soporte se dice con todas las letras, porque
 * es informacion que le importa.
 */
export function nombreDeActor(e: AuditEvent): string {
  if (e.actorType === "AGENTE") {
    return "El agente";
  }
  if (e.actorType === "SISTEMA") {
    return "El sistema";
  }
  if (esSoporte(e)) {
    return e.actorName ? `${e.actorName} (soporte de fuldu)` : "Soporte de fuldu";
  }
  return e.actorName ?? e.actorEmail ?? "Alguien del equipo";
}

/** El tipo de actor, para el detalle. */
export function tipoDeActor(e: AuditEvent): string {
  if (esSoporte(e)) return "Soporte de fuldu";
  return { USUARIO: "Usuario", AGENTE: "Agente de IA", SISTEMA: "Sistema" }[e.actorType];
}

/**
 * Si quien actuo era del equipo de Mezzi y no del negocio.
 *
 * La marca la pone el backend en el momento del evento (AuditActor.support) y
 * viaja en actorRef. Se lee por tipo y marca, no por dominio del correo:
 * adivinar por "@mezzi.app" fallaria el dia que soporte use otro dominio, y
 * senalaria por error a un cliente que trabaje en Mezzi.
 */
export const REF_SOPORTE = "soporte-mezzi";

export function esSoporte(
  actor: { actorType: AuditActorType; actorRef: string | null }
        | { type: AuditActorType; ref: string | null },
): boolean {
  const tipo = "actorType" in actor ? actor.actorType : actor.type;
  const ref = "actorRef" in actor ? actor.actorRef : actor.ref;
  return tipo === "USUARIO" && ref === REF_SOPORTE;
}

export const ACTOR_TIPO_LABEL: Record<AuditActorType, string> = {
  USUARIO: "Personas del equipo",
  AGENTE: "El agente de IA",
  SISTEMA: "Procesos automaticos",
};

// ------------------------------------------------------------------ recursos

const ENTIDAD_LABEL: Record<string, string> = {
  BUSINESS: "Negocio",
  USER: "Usuario",
  PERMISSION_PACK: "Paquete de permisos",
  CONVERSATION: "Conversacion",
  CHANNEL: "Canal",
  INTEGRATION: "Integracion",
  AI_AGENT: "Agente de IA",
  KNOWLEDGE_DOCUMENT: "Documento",
  PQRS_CASE: "Caso de PQRS",
  VACANCY: "Vacante",
  BRANCH: "Sede",
  ORDER: "Pedido",
  APPOINTMENT: "Cita",
  PRODUCT: "Producto",
  SOCIAL_COMMENT: "Comentario",
  PLAN: "Plan",
  SUPPORT_REQUEST: "Solicitud de soporte",
  SUPPORT_SESSION: "Sesion de soporte",
  CONVERSATION_ACCESS: "Permiso de conversaciones",
  ASSISTANT_CHANNEL: "Numero del asistente",
  TEMPLATE_AUTOMATION: "Seguimiento automatico",
  AUTOMATION_SEND: "Envio del seguimiento",
  CONTACT_PERMISSION: "Permiso de contacto",
  CONTACT_EXCLUSION: "Baja de contacto",
  TEMPLATE_CAMPAIGN: "Campana de plantillas",
  AGENT_TOOL: "Herramienta de agentes",
  FLEET_VEHICLE: "Vehiculo",
  FLEET_DRIVER: "Conductor",
  FLEET_CUSTOMER: "Cliente de transporte",
  FLEET_CONTRACT: "Contrato de transporte",
  FLEET_REQUIREMENT: "Requisito de servicio",
  FLEET_SERVICE: "Servicio de transporte",
  FLEET_MONTHLY: "Asignacion mensual",
};

export function etiquetaDeEntidad(tipo: string): string {
  return ENTIDAD_LABEL[tipo] ?? tipo.toLowerCase().replaceAll("_", " ");
}

// ------------------------------------------------------------------ resumen

/**
 * Parte el `summary` del backend.
 *
 * El formato lo pone AuditChange: los cambios son "campo: antes -> despues" y
 * van separados por "; ". Lo que no encaje con eso es texto libre y se toma
 * como prefijo -el nombre de a quien le paso, el numero del caso-. Si el
 * formato cambiara, esto degrada a mostrar el texto tal cual en vez de romper.
 */
export function partirResumen(summary: string | null): Resumen {
  if (!summary) return { prefijo: null, cambios: [] };

  const cambios: Cambio[] = [];
  const sueltos: string[] = [];

  for (const parte of summary.split("; ")) {
    const m = /^(.+?): (.+?) -> (.+)$/.exec(parte.trim());
    if (m) cambios.push({ campo: m[1], antes: m[2], despues: m[3] });
    else if (parte.trim()) sueltos.push(parte.trim());
  }

  return { prefijo: sueltos.length > 0 ? sueltos.join("; ") : null, cambios };
}

/**
 * Valores tecnicos que aparecen dentro de los cambios, en cristiano.
 *
 * Solo los que de verdad salen: estados de PQRS, proveedores de canal y los
 * booleanos. Lo que no este aqui se muestra tal cual, que para un nombre de
 * paquete o un titulo de producto es exactamente lo correcto.
 */
const VALOR_LABEL: Record<string, string> = {
  "(vacio)": "sin asignar",
  true: "activado",
  false: "desactivado",
  ABIERTA: "Abierta",
  EN_PROCESO: "En proceso",
  RESUELTA: "Resuelta",
  META: "WhatsApp",
  EMAIL: "Correo",
  INSTAGRAM: "Instagram",
  FACEBOOK: "Facebook",
  YCLOUD: "WhatsApp (YCloud)",
  GOOGLE_CALENDAR: "Google Calendar",
  MICROSOFT_CALENDAR: "Outlook Calendar",
  GOOGLE_DRIVE: "Google Drive",
  PLATFORM: "Correo de la plataforma",
  OWN: "Correo propio del negocio",
  "sin pack": "sin paquete",
};

export function valor(v: string): string {
  return VALOR_LABEL[v] ?? v;
}

/** Los cambios del evento, ya en espanol, para el antes/despues del detalle. */
export function cambiosLegibles(summary: string | null): Cambio[] {
  return partirResumen(summary).cambios.map((c) => ({
    campo: c.campo,
    antes: valor(c.antes),
    despues: valor(c.despues),
  }));
}

// ------------------------------------------------------------------ la frase

/** La linea de la lista: quien, que, sobre que. */
export function describir(e: AuditEvent): string {
  const accion = ACCION[e.action] ?? desconocida(e.action);
  const resumen = partirResumen(e.summary);
  return `${nombreDeActor(e)} ${accion.frase(resumen, e)}`.replace(/\s+/g, " ").trim();
}

// ------------------------------------------------------------------ fechas

const ZONA = "America/Bogota";

/**
 * "hoy 3:42 p. m.", "ayer 11:20 a. m.", "28 ago 2026, 4:12 p. m."
 *
 * El backend guarda en UTC y manda ISO; aqui se lee en hora de Colombia. La zona
 * va escrita porque esto tambien se pinta en el servidor, que puede estar en
 * UTC: sin ella, "hoy" y la hora serian los del servidor y no los del dueno.
 */
export function fechaDeEvento(iso: string): string {
  const fecha = new Date(iso);
  const hora = new Intl.DateTimeFormat("es-CO", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: ZONA,
  }).format(fecha);

  const dias = diasDeDiferencia(fecha);
  if (dias === 0) return `hoy ${hora}`;
  if (dias === 1) return `ayer ${hora}`;

  return `${new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: ZONA,
  }).format(fecha)}, ${hora}`;
}

/** La fecha entera, para el detalle. */
export function fechaCompleta(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: ZONA,
  }).format(new Date(iso));
}

function fechaCorta(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: ZONA,
  }).format(fecha);
}

/** El dia de calendario en Colombia, como numero de dias. */
function diaEnColombia(fecha: Date): number {
  const dia = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: ZONA,
  }).format(fecha);
  return Date.parse(`${dia}T00:00:00Z`) / 86_400_000;
}

/** Dias de calendario, no de 24 horas: a las 00:30 "ayer" fue hace media hora. */
function diasDeDiferencia(fecha: Date): number {
  return diaEnColombia(new Date()) - diaEnColombia(fecha);
}

// ------------------------------------------------------------------ dispositivo

/**
 * El User-Agent, en algo que se pueda leer.
 *
 * No existia una utilidad para esto en el proyecto. Se resuelve con lo minimo
 * -navegador y sistema- porque es para lo unico que sirve aqui: reconocer si
 * una accion salio del computador de la oficina o de un telefono ajeno. El
 * texto crudo sigue estando en el detalle para quien lo necesite.
 */
export function dispositivo(userAgent: string | null): string | null {
  if (!userAgent) return null;

  const navegador =
    /Edg\//.test(userAgent) ? "Edge"
    : /OPR\//.test(userAgent) ? "Opera"
    : /Chrome\//.test(userAgent) ? "Chrome"
    : /Firefox\//.test(userAgent) ? "Firefox"
    : /Safari\//.test(userAgent) ? "Safari"
    : null;

  const sistema =
    /iPhone|iPad/.test(userAgent) ? "iPhone o iPad"
    : /Android/.test(userAgent) ? "Android"
    : /Mac OS X|Macintosh/.test(userAgent) ? "Mac"
    : /Windows/.test(userAgent) ? "Windows"
    : /Linux/.test(userAgent) ? "Linux"
    : null;

  if (navegador && sistema) return `${navegador} en ${sistema}`;
  return navegador ?? sistema;
}
