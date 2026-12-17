import type { ComplementoId } from "@/lib/complementos";
import { COMPLEMENTOS } from "@/lib/complementos";

export type IntentAsistente =
  | "correo"
  | "drive"
  | "calendario"
  | "agenda"
  | "conocimiento"
  | "general";

export type ProgresoAsistente = {
  intent: IntentAsistente;
  /** Texto tipo agente: "Buscando en Gmail…" */
  buscando: string;
  /** Marker al terminar: "Gmail consultado" */
  listo: string;
  icono: "mail" | "search" | "check";
  /** Logo de marca cuando hay integración clara (Gmail, Drive…). */
  logo?: string;
};

export type SugerenciaAsistente = {
  titulo: string;
  texto: string;
  detalle: string;
  requiere?: ComplementoId[];
};

function logoDe(id: ComplementoId): string | undefined {
  return COMPLEMENTOS.find((c) => c.id === id)?.logo;
}

function tieneCorreo(instalados: ComplementoId[]) {
  return instalados.includes("gmail") || instalados.includes("outlook");
}

function etiquetaCorreo(instalados: ComplementoId[]): string {
  const gmail = instalados.includes("gmail");
  const outlook = instalados.includes("outlook");
  if (gmail && outlook) return "Gmail y Outlook";
  if (gmail) return "Gmail";
  if (outlook) return "Outlook";
  return "el correo";
}

function logoCorreo(instalados: ComplementoId[]): string | undefined {
  if (instalados.includes("gmail")) return logoDe("gmail");
  if (instalados.includes("outlook")) return logoDe("outlook");
  return undefined;
}

function etiquetaCalendario(instalados: ComplementoId[]): string {
  const g = instalados.includes("calendario");
  const o = instalados.includes("calendario-outlook");
  if (g && o) return "Google Calendar y Outlook";
  if (g) return "Google Calendar";
  if (o) return "Calendario de Outlook";
  return "la agenda";
}

function logoCalendario(instalados: ComplementoId[]): string | undefined {
  if (instalados.includes("calendario")) return logoDe("calendario");
  if (instalados.includes("calendario-outlook")) return logoDe("calendario-outlook");
  return undefined;
}

/** Detecta qué integración parece pedir la pregunta. */
export function detectarIntent(
  pregunta: string,
  instalados: ComplementoId[],
): IntentAsistente {
  const p = pregunta.toLowerCase();

  if (
    /\b(drive|google drive|carpeta|archivo|documento|pdf|precio|catalogo|catálogo|manual)\b/i.test(p)
  ) {
    if (instalados.includes("drive") || instalados.length >= 0) return "drive";
  }

  if (/\b(calendario|cita|citas|reunion|reunión|agenda|disponib)\b/i.test(p)) {
    if (
      instalados.includes("calendario") ||
      instalados.includes("calendario-outlook")
    ) {
      return "calendario";
    }
    return "agenda";
  }

  if (
    /\b(correo|correos|email|buzon|buzón|inbox|remitente|asunto|gmail|outlook|sin responder|llegaron)\b/i.test(
      p,
    )
  ) {
    return "correo";
  }

  if (/\b(conocimiento|saber|informacion|información del negocio)\b/i.test(p)) {
    return "conocimiento";
  }

  return "general";
}

/** Mensajes de progreso tipo agente, nombrando la integración. */
export function progresoPara(
  pregunta: string,
  instalados: ComplementoId[],
): ProgresoAsistente {
  const intent = detectarIntent(pregunta, instalados);

  switch (intent) {
    case "correo": {
      const donde = etiquetaCorreo(instalados);
      if (!tieneCorreo(instalados)) {
        return {
          intent,
          buscando: "Revisando si hay un buzón conectado…",
          listo: "Sin buzón conectado",
          icono: "mail",
        };
      }
      return {
        intent,
        buscando: `Buscando en ${donde}…`,
        listo: `${donde} consultado`,
        icono: "mail",
        logo: logoCorreo(instalados),
      };
    }
    case "drive":
      return {
        intent,
        buscando: instalados.includes("drive")
          ? "Buscando en Google Drive y el conocimiento…"
          : "Buscando en la base de conocimiento…",
        listo: instalados.includes("drive") ? "Drive consultado" : "Conocimiento consultado",
        icono: "search",
        logo: instalados.includes("drive") ? logoDe("drive") : undefined,
      };
    case "calendario":
      return {
        intent,
        buscando: `Consultando ${etiquetaCalendario(instalados)}…`,
        listo: `${etiquetaCalendario(instalados)} consultado`,
        icono: "search",
        logo: logoCalendario(instalados),
      };
    case "agenda":
      return {
        intent,
        buscando: "Consultando la agenda…",
        listo: "Agenda consultada",
        icono: "search",
      };
    case "conocimiento":
      return {
        intent,
        buscando: "Buscando en el conocimiento del negocio…",
        listo: "Conocimiento consultado",
        icono: "search",
      };
    default:
      return {
        intent: "general",
        buscando: "Trabajando con tus herramientas…",
        listo: "Listo",
        icono: "check",
      };
  }
}

/** Sugerencias según lo que el negocio tiene conectado. */
export function sugerenciasPara(instalados: ComplementoId[]): SugerenciaAsistente[] {
  const out: SugerenciaAsistente[] = [];
  const correo = etiquetaCorreo(instalados);

  if (tieneCorreo(instalados)) {
    out.push(
      {
        titulo: "Correo de hoy",
        texto: "Qué correos me llegaron hoy",
        detalle: `Resume lo que entró a ${correo} en las últimas horas.`,
        requiere: instalados.filter((id) => id === "gmail" || id === "outlook"),
      },
      {
        titulo: "Buscar un remitente",
        texto: "Busca el correo de ",
        detalle: `Encuentra un mensaje en ${correo} por quien lo envió o por el asunto.`,
      },
    );
  }

  if (instalados.includes("drive")) {
    out.push({
      titulo: "Buscar en Drive",
      texto: "Qué archivos tengo en Drive",
      detalle: "Lista lo que hay sincronizado desde Google Drive.",
      requiere: ["drive"],
    });
  }

  if (instalados.includes("calendario") || instalados.includes("calendario-outlook")) {
    out.push({
      titulo: "Citas de hoy",
      texto: "Qué citas tengo hoy",
      detalle: `Mira lo que hay en ${etiquetaCalendario(instalados)}.`,
    });
  }

  if (out.length === 0) {
    out.push({
      titulo: "Conectar herramientas",
      texto: "",
      detalle: "Conecta Gmail, Drive o Calendar para que el asistente pueda trabajar.",
    });
  }

  if (out.length < 3 && instalados.length > 0) {
    out.push({
      titulo: "Qué puedes hacer",
      texto: "Qué herramientas tienes conectadas y qué puedes consultar",
      detalle: "Lista clara de integraciones activas y cómo usarlas.",
    });
  }

  return out.slice(0, 3);
}

export function nombresInstalados(instalados: ComplementoId[]): string[] {
  return instalados
    .map((id) => COMPLEMENTOS.find((c) => c.id === id)?.nombre)
    .filter((n): n is NonNullable<typeof n> => n !== undefined);
}

export function subtituloVacio(instalados: ComplementoId[]): string {
  const nombres = nombresInstalados(instalados);
  if (nombres.length === 0) {
    return "Conecta un complemento para empezar. Solo lo ve tu equipo.";
  }
  if (nombres.length === 1) {
    return `Puedes preguntarle por ${nombres[0]}. Solo lo ve tu equipo.`;
  }
  if (nombres.length === 2) {
    return `Puedes preguntarle por ${nombres[0]} y ${nombres[1]}. Solo lo ve tu equipo.`;
  }
  const ultimos = nombres.slice(0, -1).join(", ");
  return `Puedes preguntarle por ${ultimos} y ${nombres[nombres.length - 1]}. Solo lo ve tu equipo.`;
}
