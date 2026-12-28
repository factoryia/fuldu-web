import { hoyEnColombia } from "@/lib/flota";
import type { CombustibleDeServicio, EstadoDeServicio, Servicio, VehiculoDeServicio } from "@/types";

/** Como se llama y como se pinta cada cosa de la programacion. Las reglas son del backend. */

type Variante = "neutral" | "success" | "warning" | "danger";

export const ESTADO_SERVICIO: Record<EstadoDeServicio, { label: string; variant: Variante }> = {
  PLANIFICADO: { label: "Planificado", variant: "neutral" },
  ASIGNADO: { label: "Asignado", variant: "success" },
  EN_CURSO: { label: "En curso", variant: "warning" },
  COMPLETADO: { label: "Completado", variant: "success" },
  CANCELADO: { label: "Cancelado", variant: "danger" },
};

export const COMBUSTIBLE_DE_SERVICIO: Record<CombustibleDeServicio, string> = {
  GASOLINA: "Gasolina",
  DIESEL: "Diésel",
  GAS: "Gas",
  ELECTRICO: "Eléctrico",
};

export const DIAS = ["L", "M", "X", "J", "V", "S", "D"] as const;
export const NOMBRES_DE_DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"] as const;

/** Lo que sigue en el viaje, que es lo que el conductor tiene que hacer. */
export type Paso = "SIN_ASIGNAR" | "TODAVIA_NO" | "PREOPERACIONAL" | "NO_APTO" | "INICIAR" | "FINALIZAR" | "LISTO" | "CANCELADO";

export function pasoDe(s: Servicio, hoy: string): Paso {
  if (s.estado === "PLANIFICADO") return "SIN_ASIGNAR";
  if (s.estado === "EN_CURSO") return "FINALIZAR";
  if (s.estado === "COMPLETADO") return "LISTO";
  if (s.estado === "CANCELADO") return "CANCELADO";
  if (s.fecha > hoy) return "TODAVIA_NO";
  if (!s.preoperacional) return "PREOPERACIONAL";
  return s.preoperacional.resultado === "NO_APTO" ? "NO_APTO" : "INICIAR";
}

/** Al lado del conductor: en que va. Null si no hay nada que decir. */
export const AVANCE: Record<Paso, { label: string; variant: Variante } | null> = {
  SIN_ASIGNAR: null,
  TODAVIA_NO: null,
  CANCELADO: null,
  PREOPERACIONAL: { label: "Pendiente preoperacional", variant: "warning" },
  NO_APTO: { label: "No apto", variant: "danger" },
  INICIAR: { label: "Preoperacional listo", variant: "success" },
  FINALIZAR: { label: "En curso", variant: "warning" },
  LISTO: { label: "Finalizado", variant: "neutral" },
};

/** "07:00:00" → "07:00". */
export const hora = (h: string) => h.slice(0, 5);

export const horario = (s: Pick<Servicio, "horaSalida" | "horaFin">) =>
  s.horaFin
    ? `${hora(s.horaSalida)} – ${hora(s.horaFin)}${s.horaFin < s.horaSalida ? " (día siguiente)" : ""}`
    : hora(s.horaSalida);

export const lugar = (ciudad: string, detalle: string | null) => (detalle ? `${ciudad}, ${detalle}` : ciudad);

export const vehiculoCorto = (v: VehiculoDeServicio) => `${v.placa} · ${v.nombre}${v.numeroInterno ? ` (N.° ${v.numeroInterno})` : ""}`;

/** "lunes, 28 de diciembre de 2026". Sin hora: se lee en UTC para que no se corra un dia. */
export const fechaLarga = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

/** "diciembre de 2026", de cualquier dia de ese mes. */
export const nombreDelMes = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export function masDias(iso: string, dias: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + dias * 86_400_000).toISOString().slice(0, 10);
}

export const primeroDelMes = (iso: string) => `${iso.slice(0, 7)}-01`;

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const esFecha = (s: string | undefined): s is string => FECHA.test(s ?? "") && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

/** Lo que pide la direccion, dentro de lo que el backend acepta: sin nada, de hoy a una semana. */
export function rangoDeServicios(q: { desde?: string; hasta?: string }, hoy = hoyEnColombia()) {
  const desde = esFecha(q.desde) ? q.desde : hoy;
  const pedido = esFecha(q.hasta) ? q.hasta : masDias(desde, 7);
  const tope = masDias(desde, 92);
  return { desde, hasta: pedido < desde ? desde : pedido > tope ? tope : pedido };
}

export const letrasDeDias = (dias: readonly number[]) => dias.map((d) => DIAS[d - 1]).join(" ");
