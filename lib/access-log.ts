import type { AuthAction, AuthFailureReason, PlatformAuthEvent } from "@/types";

/**
 * De evento tecnico a frase que se entiende, para el registro de accesos.
 *
 * Modulo aparte de lib/audit.ts a proposito. Son dos bitacoras con dos enums
 * distintos, y meterlas en el mismo diccionario habria hecho que
 * INVITATION_ACCEPTED -que existe en las dos- tuviera que significar lo mismo
 * en un sitio donde se cuenta "quien invito a quien" y en otro donde se cuenta
 * "esta credencial se estreno". Comparten la forma, no el contenido.
 *
 * El backend nunca manda texto para el usuario: manda la accion, el motivo y el
 * correo. La frase se arma aqui.
 *
 * Las funciones toman {@code PlatformAuthEvent} -lo que las dos bitacoras de
 * accesos tienen en comun- y no {@code AuthEvent}: asi las usan igual el
 * registro del negocio y el de plataforma, que son las mismas frases sobre los
 * mismos campos. Un evento del negocio encaja porque solo anade `userId`, que
 * aqui no se lee.
 */

// ---------------------------------------------------------------- acciones

/** El nombre de la accion. Es la opcion del filtro y el titulo de la fila. */
export const ACCION_LABEL: Record<AuthAction, string> = {
  LOGIN_SUCCEEDED: "Entrada correcta",
  LOGIN_FAILED: "Intento fallido",
  LOGOUT: "Cierre de sesion",
  PASSWORD_RESET_REQUESTED: "Recuperacion pedida",
  PASSWORD_CHANGED: "Contrasena cambiada",
  SECOND_FACTOR_ENABLED: "Dos pasos activados",
  SECOND_FACTOR_DISABLED: "Dos pasos desactivados",
  INVITATION_ACCEPTED: "Invitacion aceptada",
  INVITATION_EXPIRED: "Invitacion vencida",
};

export const ACCIONES = Object.keys(ACCION_LABEL) as AuthAction[];

/**
 * Por que no entro, dicho para una persona.
 *
 * Ninguno menciona la contrasena que se probo, porque no se guarda. Dicen que
 * fallo la comprobacion, no con que.
 */
export const MOTIVO_LABEL: Record<AuthFailureReason, string> = {
  UNKNOWN_EMAIL: "ese correo no tiene cuenta",
  WRONG_PASSWORD: "contrasena incorrecta",
  // La contrasena SI era: alguien la tiene y solo le paro el codigo del
  // telefono. Se dice tal cual, porque es lo que hay que ver.
  WRONG_SECOND_FACTOR: "la contrasena era correcta pero el codigo del telefono no",
  ACCOUNT_DISABLED: "la cuenta esta desactivada",
};

/**
 * Como se cuenta cada evento en la lista.
 *
 * En pasado y con el correo delante, porque en esta bitacora el correo ES el
 * sujeto: en un intento fallido no hay persona confirmada detras, solo un
 * correo que alguien tecleo.
 */
export function describir(evento: PlatformAuthEvent): string {
  switch (evento.action) {
    case "LOGIN_SUCCEEDED":
      return `${evento.email} entro`;
    case "LOGIN_FAILED":
      return `intento fallido con ${evento.email}${
        evento.reason ? `: ${MOTIVO_LABEL[evento.reason]}` : ""
      }`;
    case "LOGOUT":
      return `${evento.email} cerro su sesion`;
    case "PASSWORD_RESET_REQUESTED":
      return `${evento.email} pidio recuperar su contrasena`;
    case "PASSWORD_CHANGED":
      return `${evento.email} cambio su contrasena`;
    case "SECOND_FACTOR_ENABLED":
      return `${evento.email} activo la verificacion en dos pasos`;
    case "SECOND_FACTOR_DISABLED":
      return `${evento.email} desactivo la verificacion en dos pasos`;
    case "INVITATION_ACCEPTED":
      return `${evento.email} acepto la invitacion y estreno su cuenta`;
    case "INVITATION_EXPIRED":
      return `${evento.email} intento usar una invitacion ya vencida`;
  }
}

/**
 * Si el evento cuenta algo que salio mal.
 *
 * Es lo que decide el color de la fila. Una invitacion vencida no es un ataque,
 * pero tampoco es un acceso correcto: alguien se quedo fuera y hay que volver a
 * invitarlo, asi que se marca igual para que no pase desapercibida.
 */
export function fallo(evento: PlatformAuthEvent): boolean {
  return evento.action === "LOGIN_FAILED" || evento.action === "INVITATION_EXPIRED";
}

/** El resultado, en una palabra, para la columna de estado. */
export function resultado(evento: PlatformAuthEvent): string {
  if (evento.action === "LOGIN_FAILED") return "Fallido";
  if (evento.action === "INVITATION_EXPIRED") return "Vencida";
  return "Correcto";
}

// ---------------------------------------------------------------- fechas

/**
 * La fecha como se lee en la lista.
 *
 * Se repite el criterio de lib/audit.ts -"hoy 3:04 p. m.", "ayer", y la fecha
 * entera mas atras- porque las dos pestanas viven en la misma pantalla y dos
 * formatos de fecha distintos a dos centimetros se leen como un error.
 */
export function fechaDeEvento(iso: string): string {
  const fecha = new Date(iso);
  const hora = new Intl.DateTimeFormat("es-CO", {
    hour: "numeric",
    minute: "2-digit",
  }).format(fecha);

  const dias = diasDeDiferencia(fecha);
  if (dias === 0) return `hoy ${hora}`;
  if (dias === 1) return `ayer ${hora}`;

  return `${new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(fecha)}, ${hora}`;
}

/** Dias completos entre esa fecha y hoy, contando por dia natural y no por 24h. */
function diasDeDiferencia(fecha: Date): number {
  const hoy = new Date();
  const a = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime();
  const b = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime();
  return Math.round((a - b) / 86_400_000);
}
