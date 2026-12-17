/** Formateo de fechas para la bandeja, en espanol y relativo cuando ayuda. */

/**
 * La zona con la que se leen las horas.
 *
 * Va escrita y no se deja a la del entorno porque estas funciones corren
 * TAMBIEN en el servidor, y ahi el entorno es el del contenedor. Sin fijarla,
 * un mensaje de las 5:07 de la tarde se pintaba como las 22:07: no parece un
 * error -es una hora valida- sino que los mensajes recientes no llegan y el
 * hilo esta desordenado.
 *
 * El contenedor ademas lleva TZ=America/Bogota, que arregla los otros cuarenta
 * sitios que formatean fechas. Esto es el cinturon de la bandeja, que es la
 * pantalla donde el error se nota y donde mas caro sale.
 *
 * Constante y no un dato del negocio mientras todos sean colombianos, por lo
 * mismo que Appointment.ZONA en el backend: Colombia no cambia la hora en
 * verano, asi que esto es la verdad y no una simplificacion.
 */
const ZONA = "America/Bogota";

const rtf = new Intl.RelativeTimeFormat("es", { numeric: "auto" });

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diffSeconds = Math.round((then - Date.now()) / 1000);
  const abs = Math.abs(diffSeconds);

  if (abs < 60) return "ahora";
  if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSeconds / 3600), "hour");
  if (abs < 604800) return rtf.format(Math.round(diffSeconds / 86400), "day");

  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    timeZone: ZONA,
  }).format(then);
}

/**
 * La hora de una fila de la bandeja, corta como en WhatsApp.
 *
 * "hace 23 minutos" ocupa media cabecera de la fila y empuja el nombre hasta
 * truncarlo. Lo que hace falta ahi es ubicar el mensaje de un vistazo, no
 * medir el tiempo exacto: hoy la hora, ayer "Ayer", esta semana el dia, y mas
 * atras la fecha corta.
 *
 * Distinta de {@link relativeTime}, que sigue valiendo donde SI importa cuanto
 * hace: los avisos, las altas recientes, los comentarios.
 */
export function inboxTime(iso: string): string {
  const fecha = new Date(iso);
  const dia = (d: Date) =>
    new Intl.DateTimeFormat("es", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" })
      .format(d);

  const hoy = new Date();
  if (dia(fecha) === dia(hoy)) return clockTime(iso);

  const ayer = new Date(hoy.getTime() - 86_400_000);
  if (dia(fecha) === dia(ayer)) return "Ayer";

  // Dentro de la semana, el dia dice mas que la fecha: "mar" se ubica solo.
  if (hoy.getTime() - fecha.getTime() < 6 * 86_400_000) {
    return new Intl.DateTimeFormat("es", { timeZone: ZONA, weekday: "short" }).format(fecha);
  }

  return new Intl.DateTimeFormat("es", { timeZone: ZONA, day: "numeric", month: "short" })
    .format(fecha);
}

/**
 * La hora como se dice en Colombia: de 12, con am/pm.
 *
 * Nadie de aqui lee "14:30" a la primera. El sufijo va compacto -"2:30 pm" y no
 * "2:30 p. m."- porque esto se pinta en la cabecera de cada fila de la bandeja,
 * donde cada caracter empuja al nombre.
 */
export function clockTime(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: ZONA,
  })
    .format(new Date(iso))
    // Intl escribe "p. m." con espacios finos que ni se ven ni se pueden
    // teclear: se normalizan antes de compactarlos.
    .replace(/\u202f|\u00a0/g, " ")
    .replace(/\bp\.\s*m\.?/i, "pm")
    .replace(/\ba\.\s*m\.?/i, "am");
}

/**
 * Cuando pasa algo que esta por delante: "hoy a las 3:30 pm" o "el jue 30 oct a
 * las 3:30 pm". La hora sola no basta para algo que puede caer pasado manana:
 * se leeria como la de hoy.
 */
export function diaYHora(iso: string): string {
  const dia = (d: Date) =>
    new Intl.DateTimeFormat("es", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" })
      .format(d);
  const fecha = new Date(iso);
  if (dia(fecha) === dia(new Date())) return `hoy a las ${clockTime(iso)}`;
  const cuando = new Intl.DateTimeFormat("es", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: ZONA,
  }).format(fecha);
  return `el ${cuando} a las ${clockTime(iso)}`;
}

/**
 * Fecha de un correo, como en una bandeja: "jue 27 ago, 12:31 pm".
 *
 * De 12 y con am/pm, igual que el resto de la aplicacion: dos formatos de hora
 * en la misma pantalla se leen mal, y en el hilo de correo conviven con los
 * mensajes de chat.
 */
export function emailDateTime(iso: string): string {
  const fecha = new Intl.DateTimeFormat("es", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: ZONA,
  }).format(new Date(iso));

  return `${fecha}, ${clockTime(iso)}`;
}

/** El asunto de la respuesta: Re: una sola vez. */
export function asuntoDeRespuesta(messages: { subject?: string | null }[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const asunto = messages[i]?.subject;
    if (asunto) return asunto.toLowerCase().startsWith("re:") ? asunto : `Re: ${asunto}`;
  }
  return null;
}

/** El asunto del hilo, sin el Re: de las respuestas. */
export function asuntoDelHilo(messages: { subject?: string | null }[]): string | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const asunto = messages[i]?.subject?.trim();
    if (!asunto) continue;
    return asunto.replace(/^((re|fw|fwd)\s*:\s*)+/i, "").trim() || asunto;
  }
  return null;
}

/**
 * Entidades HTML a letra: "m&aacute;s" -> "mas" con tilde.
 *
 * Los boletines guardan el texto con entidades. La fila de la bandeja no es
 * un motor HTML, y sin esto se lee el codigo.
 */
export function decodificarHtml(texto: string): string {
  if (!texto.includes("&")) return texto;
  return texto
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_, n) => codigo(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => codigo(parseInt(h, 16)))
    .replace(/&([a-z]+);/gi, (crudo, nombre: string) => ENTIDADES[nombre] ?? ENTIDADES[nombre.toLowerCase()] ?? crudo);
}

function codigo(n: number): string {
  if (!Number.isFinite(n) || n < 1 || n > 0x10ffff) return "";
  return String.fromCodePoint(n);
}

const ENTIDADES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  aacute: "á",
  eacute: "é",
  iacute: "í",
  oacute: "ó",
  uacute: "ú",
  Aacute: "Á",
  Eacute: "É",
  Iacute: "Í",
  Oacute: "Ó",
  Uacute: "Ú",
  ntilde: "ñ",
  Ntilde: "Ñ",
  uuml: "ü",
  Uuml: "Ü",
  copy: "©",
  reg: "®",
  trade: "™",
  hellip: "…",
  ndash: "–",
  mdash: "—",
  laquo: "«",
  raquo: "»",
  iexcl: "¡",
  iquest: "¿",
};

/** Un conteo, con separador de miles. "1.284", no "1284". */
export function formatNumero(valor: number): string {
  return new Intl.NumberFormat("es-CO").format(valor);
}

/**
 * El nombre de un mes a partir de su ISO "AAAA-MM": "septiembre de 2026".
 *
 * Se construye con el dia 1 y en UTC a proposito: un `new Date("2026-09")` se
 * interpreta como medianoche UTC y, en Colombia, se leeria como el 31 de
 * agosto. El mes que llega ya viene decidido por el backend con la zona del
 * negocio; aqui solo se pone en palabras.
 */
export function nombreDeMes(iso: string): string {
  const [ano, mes] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("es", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(Date.UTC(ano, mes - 1, 1));
}

/**
 * Un dia calendario "AAAA-MM-DD" que ya decidio el backend (en hora de
 * Colombia), como fecha para ponerle nombre: se lee con getUTC* o con
 * `timeZone: "UTC"`.
 *
 * Por lo mismo que {@link nombreDeMes}: el dia ya viene decidido, aqui solo se
 * pinta. Las graficas calculaban antes "hoy" con la hora UTC del navegador y
 * buscaban en la serie los dias de esa cuenta; desde las 7 de la noche de
 * Colombia el ultimo dia ya no coincidia.
 */
export function fechaDeDia(dia: string): Date {
  const [ano, mes, numero] = dia.split("-").map(Number);
  return new Date(Date.UTC(ano, mes - 1, numero, 12));
}

/** Saldo en USD a partir de cents. $12.50, no 1250. */
export function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

/**
 * Un precio del catalogo, a partir de centavos.
 *
 * "$50.000", no "50000" ni "$50,000.00". En Colombia el punto separa miles y
 * los centavos no se escriben: un precio con decimales se lee como un error de
 * la pagina, y en una tienda publica eso cuesta la venta.
 */
export function formatCop(cents: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

/**
 * Un monto en la moneda que diga el servidor. Las ventas se cuentan en la
 * moneda principal del negocio y no se mezclan: pintarlas siempre como pesos
 * mentiria el dia que un negocio venda en dolares. Pesos sin decimales; el
 * resto con dos. Un codigo que Intl no conoce sale como numero con el codigo.
 */
export function formatMoneda(cents: number, moneda: string): string {
  if (moneda === "COP") return formatCop(cents);
  try {
    return new Intl.NumberFormat("es-CO", { style: "currency", currency: moneda }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${moneda}`;
  }
}

/**
 * El telefono de WhatsApp para una persona.
 *
 * Meta a veces lo da con espacios; a veces son solo digitos. El id del numero
 * no pasa por aqui: eso no es un telefono.
 */
export function formatWhatsApp(numero: string): string {
  const recortado = numero.trim();
  if (!recortado) return recortado;
  if (recortado.startsWith("+")) return recortado.replace(/\s+/g, " ");
  const digitos = recortado.replace(/\D/g, "");
  if (digitos.length >= 8 && digitos.length <= 15) return `+${digitos}`;
  return recortado;
}

/**
 * El mismo ejemplo, pero con la palabra clave de ESTA publicacion.
 *
 * El backend arma el mensaje de ejemplo con la palabra por defecto, que es la
 * del negocio; en la pantalla de una publicacion lo util es ver el enlace tal
 * y como le va a llegar a quien comente AHI. Solo se toca el parametro del
 * enlace: cambiar la palabra en todo el texto pisaria cualquier frase que la
 * contuviera por casualidad.
 */
export function conLaPalabraDeLaPublicacion(texto: string, palabra: string): string {
  return texto.replace(
    /([?&]text=)[^\s)<]*/g,
    (_, prefijo: string) => prefijo + encodeURIComponent(palabra),
  );
}
