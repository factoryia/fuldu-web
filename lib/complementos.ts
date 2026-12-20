/**
 * Complementos: herramientas que se instalan aparte.
 *
 * No son canales (WhatsApp, Instagram, Facebook) ni modulos (PQRS, vacantes,
 * agenda). Un complemento se conecta con su propia credencial y le da al
 * negocio algo que antes no tenia: un buzon en la bandeja, sus citas en su
 * calendario.
 *
 * <h3>Por que Gmail y Outlook son dos fichas y no una</h3>
 *
 * Porque nadie busca "correo": busca el suyo. Una sola fila llamada Correo
 * obliga a abrirla para descubrir si su proveedor esta, y quien tiene Outlook
 * se va pensando que no lo tenemos. Detras es el mismo buzon y la misma
 * pantalla; lo unico que cambia es con cual de los dos dialogos se entra.
 */
export const COMPLEMENTOS = [
  {
    id: "gmail" as const,
    proveedor: "google" as const,
    nombre: "Gmail",
    detalle: "Lee y responde el correo de Gmail desde Chats.",
    logo: "/logos/channels/gmail.svg",
    href: "/ajustes/complementos/correo?app=gmail",
  },
  {
    id: "outlook" as const,
    proveedor: "microsoft" as const,
    nombre: "Outlook",
    detalle: "Lee y responde el correo de Outlook desde Chats.",
    logo: "/logos/channels/outlook.svg",
    href: "/ajustes/complementos/correo?app=outlook",
  },
  {
    id: "calendario" as const,
    integracion: "google_calendar" as const,
    nombre: "Google Calendar",
    detalle: "Las citas de tu agenda aparecen en tu calendario.",
    logo: "/logos/channels/google-calendar.svg",
    href: "/ajustes/complementos/calendario?app=google",
  },
  {
    id: "calendario-outlook" as const,
    integracion: "microsoft_calendar" as const,
    nombre: "Calendario de Outlook",
    detalle: "Las citas de tu agenda aparecen en tu calendario de Outlook.",
    logo: "/logos/channels/outlook.svg",
    href: "/ajustes/complementos/calendario?app=outlook",
  },
  {
    id: "meet" as const,
    integracion: "google_meet" as const,
    nombre: "Google Meet",
    detalle: "Cada cita nace con su enlace de videollamada.",
    logo: "/logos/channels/google-meet.svg",
    href: "/ajustes/complementos/meet",
  },
  {
    id: "drive" as const,
    integracion: "google_drive" as const,
    nombre: "Google Drive",
    detalle: "Los archivos de una carpeta alimentan al agente.",
    logo: "/logos/channels/google-drive.svg",
    href: "/ajustes/complementos/drive",
  },
  {
    id: "siigo" as const,
    nombre: "Siigo",
    detalle: "Cada pedido pagado queda como factura en borrador en Siigo.",
    logo: "/logos/complementos/siigo.svg",
    href: "/ajustes/complementos/siigo",
  },
  {
    id: "lucia" as const,
    nombre: "Lucía",
    detalle: "Pedidos pagados e inventario conectados con Lucía.",
    logo: "/logos/complementos/lucia.svg",
    href: "/ajustes/complementos/lucia",
  },
  {
    id: "tienda" as const,
    nombre: "Tienda online",
    detalle: "El agente consulta tu catalogo y tus existencias de verdad.",
    logo: "/logos/channels/woocommerce.svg",
    href: "/ajustes/complementos/tienda",
  },
] as const;

/**
 * Los complementos que SON un calendario, con su tipo en el backend.
 *
 * Meet no esta y no es un olvido: no es un calendario, es una casilla del
 * evento que crea el calendario. Filtrar por el sufijo lo deja fuera solo.
 */
export const CALENDARIOS = COMPLEMENTOS.filter(
  (c): c is Extract<(typeof COMPLEMENTOS)[number], { integracion: string }> =>
    "integracion" in c && c.integracion.endsWith("_calendar"),
);

/**
 * Que ficha de calendario abrir. Se cae a Google por lo mismo que el correo:
 * el parametro llega de enlaces nuestros, pero tambien de marcadores viejos.
 */
export function complementoCalendario(app: string | undefined) {
  return CALENDARIOS.find((c) => c.href.endsWith(app ?? "")) ?? CALENDARIOS[0];
}

export type ComplementoId = (typeof COMPLEMENTOS)[number]["id"];

/** Con cual de los dos dialogos se entra a un buzon. */
export type ProveedorCorreo = "google" | "microsoft";

/**
 * Los complementos que SON un correo.
 *
 * Se derivan en vez de escribirse aparte: una segunda lista a mano se queda
 * descuadrada de la primera en cuanto alguien anade algo a una sola.
 */
export const CORREOS = COMPLEMENTOS.filter(
  (c): c is Extract<(typeof COMPLEMENTOS)[number], { proveedor: ProveedorCorreo }> =>
    "proveedor" in c,
);

/**
 * Que ficha de correo abrir a partir de lo que traiga la URL.
 *
 * Se cae a Gmail y no se falla: {@code ?app=} lo escribe un enlace nuestro,
 * pero tambien llega en marcadores viejos -y el callback del backend vuelve
 * sin el- y una pantalla de error ahi seria absurda.
 */
export function complementoCorreo(app: string | undefined) {
  return CORREOS.find((c) => c.id === app) ?? CORREOS[0];
}

/** El id de la ficha que corresponde a un canal ya conectado. */
export function fichaDelCanal(emailProvider: string | null | undefined): ComplementoId | null {
  if (emailProvider === "MICROSOFT") return "outlook";
  if (emailProvider === "GOOGLE") return "gmail";
  // Una clave de aplicacion no dice de quien es el buzon. Antes de inventarlo
  // por el dominio -que falla con cualquier dominio propio- no se marca
  // ninguna: la ficha ya avisa de que hay un buzon puesto.
  return null;
}

/** El id de la ficha que corresponde a una integracion ya conectada. */
export function fichaDeIntegracion(tipo: string): ComplementoId | null {
  if (tipo === "GOOGLE_CALENDAR") return "calendario";
  if (tipo === "MICROSOFT_CALENDAR") return "calendario-outlook";
  if (tipo === "GOOGLE_DRIVE") return "drive";
  if (tipo === "GOOGLE_MEET") return "meet";
  return null;
}

/**
 * La ficha de producto de cada correo.
 *
 * El catalogo es una fila; al abrirla hay que entender que hace, como se
 * conecta y que datos toca. Vive aqui para que el catalogo y la ficha no
 * puedan contar historias distintas.
 */
export const FICHAS_CORREO = {
  gmail: {
    nombre: "Gmail",
    subtitulo: "Lee y responde el correo de Gmail desde Chats.",
    descripcion:
      "Los mensajes del buzon entran a la bandeja junto a WhatsApp y se responden ahi.",
    capacidades: [
      "Los correos nuevos aparecen en Chats, al lado de WhatsApp",
      "Responde el hilo desde la bandeja, sin abrir Gmail",
      "El agente atiende el buzon con el mismo contexto del negocio",
    ],
    aplicacion: "Gmail",
    aviso:
      "Al conectar Gmail, fuldu lee y envia correos para mostrarlos en Chats. Se abre la pantalla de Google y eliges la cuenta: tu contrasena no pasa por aqui. Puedes desconectar cuando quieras.",
  },
  outlook: {
    nombre: "Outlook",
    subtitulo: "Lee y responde el correo de Outlook desde Chats.",
    descripcion:
      "Los mensajes del buzon entran a la bandeja junto a WhatsApp y se responden ahi. Sirve igual para una cuenta de empresa (Microsoft 365) que para una personal de outlook.com o hotmail.com.",
    capacidades: [
      "Los correos nuevos aparecen en Chats, al lado de WhatsApp",
      "Responde el hilo desde la bandeja, sin abrir Outlook",
      "El agente atiende el buzon con el mismo contexto del negocio",
    ],
    aplicacion: "Outlook",
    aviso:
      "Al conectar Outlook, fuldu lee y envia correos para mostrarlos en Chats. Se abre la pantalla de Microsoft y eliges la cuenta: tu contrasena no pasa por aqui. Puedes desconectar cuando quieras.",
  },
} as const;

export const INFO_CORREO = {
  funcionalidades: "Lectura, escritura",
  categoria: "Comunicacion",
  desarrollador: "fuldu",
  version: "0.1",
} as const;

/**
 * La ficha de Meet. No se conecta: se enciende sobre el Calendar ya autorizado.
 */
export const FICHA_MEET = {
  nombre: "Google Meet",
  subtitulo: "Cada cita nace con su enlace de videollamada.",
  descripcion:
    "Al agendar, el evento de Google Calendar sale con su sala. El agente se la pasa al cliente.",
  capacidades: [
    "Cada cita nueva lleva su enlace de Meet en el evento",
    "El agente se lo pasa al cliente al agendar",
    "Las citas que ya existian no cambian: el enlace se crea al agendar",
  ],
  aplicacion: "Google Meet",
  aviso:
    "Meet no se conecta aparte: la sala se crea dentro del evento de tu Google Calendar, " +
    "con el permiso que ya le diste al conectarlo. Aqui no hay que autorizar nada otra vez. " +
    "Puedes apagarlo cuando quieras; las citas que ya tenian enlace lo conservan.",
} as const;

export const INFO_MEET = {
  funcionalidades: "Videollamada en citas",
  depende: "Google Calendar",
  categoria: "Agenda",
  desarrollador: "fuldu",
  version: "0.1",
} as const;
