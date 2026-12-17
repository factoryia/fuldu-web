import type { InsumoDelMaestro } from "@/types";

/** AAAA-MM-DD sin zona horaria: las fechas del maestro son dias, no instantes. */
const aFecha = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!));
};
export const aIso = (d: Date) => d.toISOString().slice(0, 10);
const masDias = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const masMeses = (d: Date, n: number) => {
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + n;
  const ultimo = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), ultimo)));
};
/** El lunes de esa semana (o el mismo dia si es lunes). */
const lunesDe = (d: Date) => masDias(d, -((d.getUTCDay() + 6) % 7));

/**
 * Las entregas de un insumo por frecuencia entre dos dias (inclusive), cada una
 * en el lunes de su semana: la misma regla del servidor
 * (InsumoDelMaestro.entregasEntre). Con un multiplo de 30 cuenta en meses.
 */
export function entregasEntre(
  i: Pick<InsumoDelMaestro, "frecuenciaDias" | "fechaBase">,
  desde: string,
  hasta: string,
): string[] {
  if (!i.frecuenciaDias || !i.fechaBase) return [];
  const base = aFecha(i.fechaBase), d = aFecha(desde), h = aFecha(hasta);
  const r: string[] = [];
  for (let k = 1; k < 2000; k++) {
    const cruda = i.frecuenciaDias % 30 === 0
      ? masMeses(base, (i.frecuenciaDias / 30) * k)
      : masDias(base, i.frecuenciaDias * k);
    const lunes = lunesDe(cruda);
    if (lunes > h) break;
    if (lunes >= d) r.push(aIso(lunes));
  }
  return r;
}

export interface SemanaDelCalendario {
  /** El domingo del pedido. */
  pedido: string;
  /** El lunes en que empieza la entrega. */
  entrega: string;
  insumos: { nombre: string; entregas: number; cantidad: number; unidad: string | null }[];
}

/**
 * Las proximas semanas de pedido desde un dia: que insumos por frecuencia
 * entran en cada domingo de pedido y cuanto (una o varias entregas).
 */
export function calendario(insumos: InsumoDelMaestro[], hoy: string, semanas = 8): SemanaDelCalendario[] {
  const conCalendario = insumos.filter((i) => i.modalidad === "FRECUENCIA" && i.habilitado);
  // El primer domingo de pedido desde hoy (hoy mismo si es domingo).
  const h = aFecha(hoy);
  let domingo = masDias(h, (7 - h.getUTCDay()) % 7);
  const r: SemanaDelCalendario[] = [];
  for (let n = 0; n < semanas; n++, domingo = masDias(domingo, 7)) {
    const desde = aIso(masDias(domingo, 1)), hasta = aIso(masDias(domingo, 7));
    r.push({
      pedido: aIso(domingo),
      entrega: desde,
      insumos: conCalendario
        .map((i) => {
          const entregas = entregasEntre(i, desde, hasta).length;
          return { nombre: i.nombre, entregas, cantidad: (i.cantidadPorEntrega ?? 1) * entregas, unidad: i.unidad };
        })
        .filter((x) => x.entregas > 0),
    });
  }
  return r;
}
