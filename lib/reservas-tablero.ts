import type { Reservation, ReservationStatus } from "@/types";

/**
 * El tablero de Reservas (kanban): una columna por estado y las tarjetas se
 * arrastran entre columnas. Aqui solo las reglas, para probarlas sin pintar.
 *
 * Agenda es un calendario de citas; Reservas, el dia del restaurante: quien
 * viene, quien llego, quien no vino.
 */

export const ZONA = "America/Bogota";

export interface Columna {
  estado: ReservationStatus;
  titulo: string;
  vacia: string;
}

export const COLUMNAS: Columna[] = [
  { estado: "CONFIRMED", titulo: "Por llegar", vacia: "Nadie pendiente por llegar." },
  { estado: "ARRIVED", titulo: "Llegaron", vacia: "Arrastra aquí a quien ya llegó." },
  { estado: "NO_SHOW", titulo: "No vinieron", vacia: "Nadie faltó." },
  { estado: "CANCELLED", titulo: "Canceladas", vacia: "Sin cancelaciones." },
];

/** Igual que el backend (Reservation.moverA): una cancelada no puede "no venir". */
export function puedeMover(desde: ReservationStatus, hacia: ReservationStatus): boolean {
  if (desde === hacia) return false;
  return !(desde === "CANCELLED" && hacia === "NO_SHOW");
}

const DIA = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" });
const HORA = new Intl.DateTimeFormat("es-CO", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hour12: false });

/** "2026-10-12": el dia en la hora del negocio, no la del navegador. */
export function claveDia(fecha: Date | string): string {
  return DIA.format(typeof fecha === "string" ? new Date(fecha) : fecha);
}

export function horaDe(iso: string): string {
  return HORA.format(new Date(iso));
}

/** Suma dias a una clave "AAAA-MM-DD" sin pasar por la zona del navegador. */
export function moverDia(clave: string, dias: number): string {
  const [a, m, d] = clave.split("-").map(Number);
  const f = new Date(Date.UTC(a, m - 1, d + dias, 12));
  return f.toISOString().slice(0, 10);
}

export function tituloDia(clave: string, hoy: string): string {
  if (clave === hoy) return "Hoy";
  if (clave === moverDia(hoy, 1)) return "Mañana";
  if (clave === moverDia(hoy, -1)) return "Ayer";
  const [a, m, d] = clave.split("-").map(Number);
  return new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(a, m - 1, d, 12)),
  );
}

/** Las reservas de ese dia, por columna y por hora. */
export function agrupar(reservas: Reservation[], dia: string): Record<ReservationStatus, Reservation[]> {
  const grupos: Record<ReservationStatus, Reservation[]> = { CONFIRMED: [], ARRIVED: [], NO_SHOW: [], CANCELLED: [] };
  for (const r of reservas) {
    if (claveDia(r.startsAt) !== dia) continue;
    (grupos[r.status] ?? grupos.CONFIRMED).push(r);
  }
  for (const lista of Object.values(grupos)) lista.sort((x, y) => x.startsAt.localeCompare(y.startsAt));
  return grupos;
}

export function totales(lista: Reservation[]): { reservas: number; personas: number } {
  return { reservas: lista.length, personas: lista.reduce((s, r) => s + r.partySize, 0) };
}

/** El cambio optimista: la tarjeta salta de columna antes de que responda el servidor. */
export function moverLocal(reservas: Reservation[], id: string, estado: ReservationStatus): Reservation[] {
  return reservas.map((r) =>
    r.id === id ? { ...r, status: estado, active: estado === "CONFIRMED" || estado === "ARRIVED" } : r,
  );
}

export interface ResumenDelDia {
  dia: string;
  /** Las que siguen en pie (por llegar o ya llegaron). */
  reservas: number;
  personas: number;
}

/**
 * Los dias que siguen, desde `desde`, con cuantas reservas en pie tiene cada
 * uno: la tira de dias del tablero. Sin ella, una reserva del sabado no se
 * veia desde el tablero de hoy y parecia que no existia (Pachamama, 29 de
 * octubre de 2026: el agente decia "ya tienes una reserva" y en Reservas no
 * aparecia nada).
 */
export function resumenDeDias(reservas: Reservation[], desde: string, cuantos: number): ResumenDelDia[] {
  const dias = Array.from({ length: cuantos }, (_, i) => moverDia(desde, i));
  const porDia = new Map(dias.map((d) => [d, { dia: d, reservas: 0, personas: 0 }]));
  for (const r of reservas) {
    if (!r.active) continue;
    const resumen = porDia.get(claveDia(r.startsAt));
    if (!resumen) continue;
    resumen.reservas++;
    resumen.personas += r.partySize;
  }
  return dias.map((d) => porDia.get(d)!);
}

/** La primera reserva en pie despues del dia `dia`, si hay. */
export function siguienteReserva(reservas: Reservation[], dia: string): Reservation | null {
  return (
    reservas
      .filter((r) => r.active && claveDia(r.startsAt) > dia)
      .sort((x, y) => x.startsAt.localeCompare(y.startsAt))[0] ?? null
  );
}

/** "sáb 31": la etiqueta corta de un dia en la tira. */
export function diaCorto(clave: string): { semana: string; numero: number } {
  const [a, m, d] = clave.split("-").map(Number);
  const semana = new Intl.DateTimeFormat("es-CO", { weekday: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(a, m - 1, d, 12)))
    .replace(".", "");
  return { semana, numero: d };
}
