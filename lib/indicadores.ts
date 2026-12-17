/**
 * Piezas comunes de los indicadores de la Tienda, PQRS, Reservas y el inicio.
 *
 * Los numeros llegan calculados del servidor; aqui solo se comparan y se ponen
 * en palabras, siempre igual en todas las pantallas.
 */

/**
 * Cuanto cambio una cifra frente a su tramo anterior, en porcentaje entero.
 * Null cuando antes no hubo nada: un "+100 %" sobre cero no dice nada.
 */
export function variacion(actual: number, anterior: number): number | null {
  if (anterior <= 0) return null;
  return Math.round(((actual - anterior) / anterior) * 100);
}

/** "+12 %", "-5 %", "igual". Null queda en null para que quien pinte decida. */
export function textoDeVariacion(v: number | null): string | null {
  if (v == null) return null;
  if (v === 0) return "igual";
  return `${v > 0 ? "+" : ""}${v} %`;
}

/** Una tasa de 0 a 1 como porcentaje entero: 0.256 -> "26 %". Sin dato, "—". */
export function porcentaje(tasa: number | null | undefined): string {
  if (tasa == null) return "—";
  return `${Math.round(tasa * 100)} %`;
}

/** Diferencia en puntos entre dos tasas de 0 a 1: "+4 pts". Null si falta alguna. */
export function textoDePuntos(actual: number | null, anterior: number | null): string | null {
  if (actual == null || anterior == null) return null;
  const puntos = Math.round((actual - anterior) * 100);
  if (puntos === 0) return "igual";
  return `${puntos > 0 ? "+" : ""}${puntos} pts`;
}

/** El listado de pedidos con el filtro de pendientes ya puesto: la Tienda y el inicio llevan aqui. */
export const PEDIDOS_PENDIENTES = "/admin/pedidos?estado=PENDING";

/** Con que se compara cada tramo de ventas, en palabras. */
export const CONTRA_QUE: Record<"HOY" | "ULTIMOS_7_DIAS" | "MES", string> = {
  HOY: "vs ayer a la misma hora",
  ULTIMOS_7_DIAS: "vs los 7 dias anteriores",
  MES: "vs el mes pasado a esta altura",
};

/**
 * Por debajo de esta cantidad de casos una mediana o una tasa se muestra con
 * aviso: con tres reservas, un 33 % es una sola persona.
 */
export const POCOS_CASOS = 5;

export const ORIGEN_DE_RESERVA: Record<string, string> = {
  AGENT: "Agente",
  MANUAL: "Equipo",
  CALL: "Llamada",
  WALK_IN: "Sin reserva",
  COURTESY: "Cortesia",
  FORM: "Formulario",
};

/** Lunes primero, como se lee una semana en Colombia. */
export const DIAS_DE_LA_SEMANA: { key: string; label: string }[] = [
  { key: "MONDAY", label: "Lun" },
  { key: "TUESDAY", label: "Mar" },
  { key: "WEDNESDAY", label: "Mie" },
  { key: "THURSDAY", label: "Jue" },
  { key: "FRIDAY", label: "Vie" },
  { key: "SATURDAY", label: "Sab" },
  { key: "SUNDAY", label: "Dom" },
];

export const TIPO_DE_PQRS: Record<string, string> = {
  PETICION: "Peticion",
  QUEJA: "Queja",
  RECLAMO: "Reclamo",
  SUGERENCIA: "Sugerencia",
  FELICITACION: "Felicitacion",
};

export const NOMBRE_DE_CANAL: Record<string, string> = {
  META: "WhatsApp",
  YCLOUD: "WhatsApp",
  INSTAGRAM: "Instagram",
  FACEBOOK: "Messenger",
  EMAIL: "Correo",
};
