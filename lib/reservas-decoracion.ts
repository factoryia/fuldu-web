/**
 * Pesos y fechas de las reservas, para la pantalla.
 *
 * Fuera de los componentes para probarlos sin montar nada.
 */

/** "$400.000": centavos a pesos, con punto de miles como se escribe aqui. */
export function pesos(cents: number | null | undefined): string {
  if (cents == null) return "";
  return `$${Math.round(cents / 100).toLocaleString("es-CO", { maximumFractionDigits: 0 }).replace(/,/g, ".")}`;
}

/**
 * "400.000", "$400.000" o "400000" son cuatrocientos mil pesos: se quitan los
 * separadores, como en Productos. Vacio o sin digitos es null.
 */
export function aCentavos(valor: string): number | null {
  const digitos = valor.replace(/[^0-9]/g, "");
  if (digitos === "") return null;
  const n = Number(digitos);
  return Number.isSafeInteger(n * 100) ? n * 100 : null;
}

/** El instante de la reserva en el dia y la hora locales del navegador. */
export function fechaYHoraLocales(iso: string): { fecha: string; hora: string } {
  const d = new Date(iso);
  const dos = (n: number) => String(n).padStart(2, "0");
  return {
    fecha: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`,
    hora: `${dos(d.getHours())}:${dos(d.getMinutes())}`,
  };
}

/** Lo que incluye un paquete, escrito uno por linea. */
export function elementos(texto: string): string[] {
  return texto
    .split("\n")
    .map((l) => l.replace(/^[\s•\-✔️*]+/u, "").trim())
    .filter(Boolean);
}
