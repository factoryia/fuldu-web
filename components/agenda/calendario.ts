import { clockTime } from "@/lib/format";

/**
 * Aritmetica de calendario, sin dependencias.
 *
 * Son cuatro funciones sobre Date y no una libreria porque es lo unico que
 * hace falta: rejilla del mes, semana y comparar dias. Traer una libreria de
 * fechas entera para esto engorda el paquete que baja el navegador a cambio de
 * nada.
 *
 * Todo trabaja en hora LOCAL a proposito. Que dia cae una cita depende de
 * quien mira, y el navegador es el unico que lo sabe.
 */

export const DIAS = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"];

/** Lunes de la semana a la que pertenece la fecha. */
export function lunesDe(fecha: Date): Date {
  const d = new Date(fecha);
  d.setHours(0, 0, 0, 0);
  // getDay() da 0 para domingo; aqui la semana empieza en lunes, que es como
  // se lee una agenda de trabajo.
  const desplazamiento = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - desplazamiento);
  return d;
}

/**
 * Las seis semanas que se pintan en la vista de mes.
 *
 * Siempre seis, aunque el mes quepa en cinco: si la rejilla cambiara de alto
 * al pasar de mes, el contenido saltaria bajo el cursor.
 */
export function rejillaDelMes(referencia: Date): Date[] {
  const primero = new Date(referencia.getFullYear(), referencia.getMonth(), 1);
  const inicio = lunesDe(primero);

  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(inicio);
    d.setDate(inicio.getDate() + i);
    return d;
  });
}

export function semanaDe(referencia: Date): Date[] {
  const inicio = lunesDe(referencia);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(inicio);
    d.setDate(inicio.getDate() + i);
    return d;
  });
}

export function mismoDia(a: Date, b: Date): boolean {
  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  );
}

export function esHoy(fecha: Date): boolean {
  return mismoDia(fecha, new Date());
}

/** Clave estable de un dia, para agrupar e indexar. */
export function claveDia(fecha: Date | string): string {
  const d = typeof fecha === "string" ? new Date(fecha) : fecha;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

/**
 * La hora de una cita, igual que en la bandeja: de 12 y con am/pm.
 *
 * Con clockTime y no con toLocaleTimeString suelto, que ademas usaba la zona
 * del navegador: una cita de las 8 de la manana se veia a otra hora para quien
 * tuviera el equipo en otro huso.
 */
export function hora(iso: string): string {
  return clockTime(iso);
}

export function nombreMes(fecha: Date): string {
  return fecha.toLocaleDateString("es-CO", { month: "long", year: "numeric" });
}
