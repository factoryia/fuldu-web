/**
 * Las cantidades del inventario dichas como las dice una persona: con su unidad
 * y sin ceros de mas. La clasificacion (pedir ya, pedir el domingo, alcanza) la
 * hace el backend (PedidoSugeridoService), para que la pantalla y el asistente
 * digan lo mismo.
 */

/** "GRAMOS" → "g". El POS las escribe en mayuscula y completas. */
export function unidadCorta(unidad: string | null | undefined): string {
  const u = (unidad ?? "").trim().toUpperCase();
  if (u.startsWith("GRAM")) return "g";
  if (u.startsWith("KILO")) return "kg";
  if (u.startsWith("LIBRA")) return "lb";
  if (u.startsWith("UNID") || u === "") return "und";
  return u.toLowerCase();
}

/**
 * En que unidad se escriben el minimo y el maximo. Lo guardado va en la del
 * POS, pero si el POS cuenta en gramos se escribe en kilos: el aceite se gasta
 * en "5 kg" por semana y nadie pone un minimo de 10.000 g (Al Carbon, 30 oct
 * 2026: escribieron 10 pensando en kilos y quedaron 10 gramos).
 *
 * @returns la etiqueta y por cuanto se multiplica lo escrito para guardarlo.
 */
export function unidadDeLimite(unidad: string | null | undefined): { etiqueta: string; factor: number } {
  const u = unidadCorta(unidad);
  return u === "g" ? { etiqueta: "kg", factor: 1000 } : { etiqueta: u, factor: 1 };
}

/** De lo escrito a lo guardado (en la unidad del POS), sin decimales de coma flotante. */
export function aUnidadDelPos(n: number | null, factor: number): number | null {
  return n === null ? null : Math.round(n * factor * 1000) / 1000;
}

/** De lo guardado a lo que se ve en el campo. */
export function aUnidadDeLimite(n: number | null, factor: number): number | null {
  return n === null ? null : Math.round((n / factor) * 1000) / 1000;
}

/**
 * Una cantidad con su unidad, legible: 6100 gramos → "6,1 kg", 12 → "12 und".
 * Los gramos pasan a kilos desde 1.000; nadie pide "6.100 g" de puerro.
 */
export function cantidad(n: number, unidad: string | null | undefined): string {
  let valor = n;
  let u = unidadCorta(unidad);
  if (u === "g" && Math.abs(n) >= 1000) {
    valor = n / 1000;
    u = "kg";
  }
  return `${valor.toLocaleString("es-CO", { maximumFractionDigits: 1 })} ${u}`;
}

/** "2 días", "1 día", "menos de 1 día". */
export function duracion(dias: number): string {
  if (dias <= 0) return "agotado";
  if (dias < 1) return "menos de 1 día";
  const d = Math.floor(dias);
  return d === 1 ? "1 día" : `${d} días`;
}
