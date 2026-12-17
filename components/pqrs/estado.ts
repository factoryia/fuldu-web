import type { PqrsStatus, PqrsType } from "@/types";

/**
 * Como se pinta cada estado y a donde puede ir desde ahi.
 *
 * Vive aparte de los componentes porque lo usan la lista y el detalle, y
 * porque el orden de los estados -abierta, en proceso, resuelta, cerrada- es
 * una decision del producto y no de una pantalla.
 */

export type BadgeTone = "neutral" | "success" | "warning" | "danger";

export const TONO_ESTADO: Record<PqrsStatus, BadgeTone> = {
  // Un caso recien llegado que nadie ha tocado es lo que hay que mirar hoy.
  ABIERTA: "danger",
  EN_PROCESO: "warning",
  RESUELTA: "success",
  CERRADA: "neutral",
};

/**
 * Las quejas y los reclamos se destacan; el resto no.
 *
 * Una felicitacion pintada en rojo hace que el panel se lea como si todo
 * fueran problemas, y entonces deja de servir para encontrar los que si lo son.
 */
export const TONO_TIPO: Record<PqrsType, BadgeTone> = {
  PETICION: "neutral",
  QUEJA: "warning",
  RECLAMO: "danger",
  SUGERENCIA: "neutral",
  FELICITACION: "success",
};

/**
 * A que estados se puede mover un caso desde el que tiene.
 *
 * No es una maquina de estados estricta -desde cualquiera se puede volver
 * atras- pero si evita ofrecer el boton que no lleva a ningun sitio: "resolver"
 * en un caso ya resuelto solo sirve para volver a sellar la fecha.
 */
export function siguientesEstados(actual: PqrsStatus): PqrsStatus[] {
  switch (actual) {
    case "ABIERTA":
      return ["EN_PROCESO", "RESUELTA", "CERRADA"];
    case "EN_PROCESO":
      return ["RESUELTA", "CERRADA"];
    case "RESUELTA":
    case "CERRADA":
      return ["ABIERTA"];
  }
}

/**
 * Zona en la que se leen las fechas del panel, como desplazamiento fijo.
 *
 * Misma constante y mismo motivo que Appointment.ZONA en el backend: Colombia
 * esta en UTC-05:00 todo el ano y no cambia la hora en verano, asi que un
 * desplazamiento constante es la verdad y no una simplificacion. El dia que
 * entre un negocio de otro pais hay que traerla del negocio, igual que alli.
 */
const BOGOTA_OFFSET_MIN = -5 * 60;

/** Meses propios. Ver el porque en fechaCorta. */
const MESES = [
  "ene", "feb", "mar", "abr", "may", "jun",
  "jul", "ago", "sep", "oct", "nov", "dic",
];

/**
 * Fecha corta y legible: "25 de ago, 02:01 p. m.".
 *
 * Se arma a mano en vez de con toLocaleDateString, y no por gusto: el
 * formateador de Node y el del navegador NO dan el mismo texto. Entre "p." y
 * "m." Node (ICU 77) mete un espacio duro U+00A0 y Chromium uno normal U+0020.
 * En pantalla son indistinguibles, pero React compara el HTML del servidor con
 * el del cliente caracter a caracter, asi que la lista fallaba la hidratacion
 * con un diff que nadie podia ver.
 *
 * Fijar la zona no bastaba: la diferencia era del separador, no de la hora.
 * Pero se fija igual, porque sin ella el servidor formatea en SU zona -UTC en
 * cualquier despliegue- y el navegador en la del cliente, y entonces al diff
 * invisible se le suman cinco horas de desfase real.
 *
 * Los meses tambien son propios: sus abreviaturas cambian entre versiones de
 * ICU, y basta con que una difiera para volver al mismo fallo en septiembre.
 * Es la misma decision que ya tomo components/agenda/calendario.ts al escribir
 * su aritmetica de fechas en vez de confiarla a una libreria.
 */
export function fechaCorta(iso: string): string {
  const instante = new Date(iso);
  if (Number.isNaN(instante.getTime())) return "";

  // Se desplaza el instante y luego se leen los campos con getUTC*, que dan
  // los mismos numeros en cualquier maquina. getHours() daria la hora de donde
  // corra el proceso, que es justo lo que hay que evitar.
  const enBogota = new Date(instante.getTime() + BOGOTA_OFFSET_MIN * 60_000);

  const hora24 = enBogota.getUTCHours();
  const hora12 = hora24 % 12 === 0 ? 12 : hora24 % 12;
  const periodo = hora24 < 12 ? "a. m." : "p. m.";

  const dia = enBogota.getUTCDate();
  const mes = MESES[enBogota.getUTCMonth()];
  const hh = String(hora12).padStart(2, "0");
  const mm = String(enBogota.getUTCMinutes()).padStart(2, "0");

  return `${dia} de ${mes}, ${hh}:${mm} ${periodo}`;
}
