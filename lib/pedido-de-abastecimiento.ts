import type { PedidoParaEnviar } from "@/lib/api";
import { cantidad, unidadCorta } from "@/lib/inventario";
import { numero } from "@/lib/minimos-y-maximos";
import type {
  FrecuenciaFueraDeFecha,
  InsumoDelPedido,
  PedidoSugerido,
} from "@/types";

/**
 * Lo que la sede edita antes de confirmar su pedido (Al Carbon, 23 oct 2026):
 * cuanto pide de cada insumo -arranca en lo sugerido- y, si se pasa de lo que
 * su maximo deja pedir o pide mucho mas de lo sugerido (spec ABA-04 del 24 de
 * octubre), por que. Sin justificar no se envia; el backend lo vuelve a exigir
 * con el POS y el maximo guardado, sin creerle a la pantalla.
 */

export interface Edicion {
  cantidad: string;
  justificacion: string;
  /** Lo que la sede conto, para los insumos que se cuentan a mano (ABA-07). */
  contado?: string;
}

/**
 * El insumo recalculado con lo que la sede conto (ABA-07): la misma regla del
 * servidor -lo que necesita menos lo que hay, con tope en el maximo y
 * subiendo al maximo si quedo en el minimo-. Sin conteo, el insumo tal cual.
 */
/**
 * Si lo que hay se escribe a mano. Todo insumo MANUAL se cuenta, tenga o no
 * minimo y maximo: antes solo los que tenian limites dejaban escribir lo que
 * hay (QA Al Carbon, 10 nov 2026).
 */
export function seCuentaAMano(i: InsumoDelPedido): boolean {
  return i.contado || i.modalidad === "MANUAL";
}

/**
 * Un insumo manual que la sede todavia no conto. Mientras no escriba lo que
 * tiene no hay sugerido ni nada que justificar: primero se cuenta.
 */
export function faltaContar(i: InsumoDelPedido, e: Edicion | undefined): boolean {
  return i.modalidad === "MANUAL" && (e?.contado ?? "").trim() === "";
}

/** Sin tildes ni mayusculas: "pina" encuentra "Piña". */
export function sinTildes(s: string): string {
  return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Busca por pedazos de palabras, en cualquier orden: "adob pin" encuentra "Adobo de piña". */
export function coincide(nombre: string, busqueda: string): boolean {
  const n = sinTildes(nombre);
  return sinTildes(busqueda)
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => n.includes(w));
}

export function conConteo(
  i: InsumoDelPedido,
  e: Edicion | undefined,
): InsumoDelPedido {
  if (!seCuentaAMano(i) || e?.contado === undefined || e.contado.trim() === "")
    return i;
  const n = numero(e.contado);
  if (n === null || Number.isNaN(n) || n < 0) return i;
  const hay = n;
  const tope = i.maximo === null ? null : Math.max(0, i.maximo - hay);
  const base = Math.max(0, Math.ceil(i.necesitaSemana - hay));
  let sugerido = tope === null ? base : Math.min(base, Math.ceil(tope));
  if (i.minimo !== null && hay <= i.minimo) {
    sugerido = Math.max(
      sugerido,
      Math.ceil(Math.max(0, (i.maximo ?? i.minimo) - hay)),
    );
  }
  const pct =
    i.normalHasta !== null && i.sugerido > 0
      ? i.normalHasta / i.sugerido - 1
      : 0.3;
  return {
    ...i,
    existencia: hay,
    tope,
    sugeridoBase: base,
    sugerido,
    normalHasta: Math.ceil(sugerido * (1 + Math.max(0, pct)) - 1e-9),
  };
}

export type Ediciones = Record<string, Edicion>;

const texto = (n: number) => String(n).replace(".", ",");

/**
 * Cuantas unidades del POS trae la unidad en que pide la sede (tarea 4 de Al
 * Carbon, 11 nov 2026): las papas se piden por paquete de 20 porciones. 1 si
 * se pide en la unidad del POS.
 */
export function factorDeCompra(i: InsumoDelPedido): number {
  return i.factorCompra && i.factorCompra > 1 ? i.factorCompra : 1;
}

/** El nombre de la unidad en que pide la sede; null si es la del POS. */
export function unidadDeCompra(i: InsumoDelPedido): string | null {
  return i.unidadCompra?.trim() || null;
}

/** Una cantidad del POS en la unidad en que pide la sede (20 porciones: 1 paquete). */
export function enCompra(i: InsumoDelPedido, n: number): number {
  return Math.round((n / factorDeCompra(i)) * 1000) / 1000;
}

/**
 * Una cantidad del POS dicha como la pide la sede: "2 paquete" si pide por
 * paquetes, o en la unidad del POS si no.
 */
export function enSuUnidad(i: InsumoDelPedido, n: number): string {
  const u = unidadDeCompra(i);
  return u ? `${texto(enCompra(i, n))} ${u.toLowerCase()}` : cantidad(n, i.unidad);
}

/** La unidad que va al lado del campo donde la sede escribe lo que pide. */
export function unidadEnQuePide(i: InsumoDelPedido): string {
  return unidadDeCompra(i)?.toLowerCase() ?? unidadCorta(i.unidad);
}

export function edicionesIniciales(pedido: PedidoSugerido): Ediciones {
  const e: Ediciones = {};
  for (const i of pedido.insumos)
    e[i.productRef] = {
      cantidad: i.sugerido > 0 ? texto(enCompra(i, i.sugerido)) : "",
      justificacion: "",
    };
  return e;
}

/**
 * Cuanto pide, en la unidad del POS: vacio es cero; algo que no es un numero
 * (o negativo) es null. La sede escribe en su unidad de compra; con el factor
 * se pasa a la del POS, que es en la que el servidor valida y traslada.
 */
export function cantidadPedida(e: Edicion | undefined, factor = 1): number | null {
  const n = numero(e?.cantidad);
  if (n === null) return 0;
  if (Number.isNaN(n) || n < 0) return null;
  return factor === 1 ? n : Math.round(n * factor * 1000) / 1000;
}

/** Si pide mas de lo que su maximo deja (maximo menos lo que hay). */
export function pasaDelMaximo(i: InsumoDelPedido, cantidad: number): boolean {
  return i.tope !== null && cantidad > i.tope + 1e-9;
}

/**
 * Por que hay que justificar lo que pide: "maximo" si pasa de lo que su
 * maximo deja, "sugerido" si pide mas de lo sugerido mas el porcentaje del
 * negocio (tenga o no maximo), "minimo" si con lo que pide queda por debajo
 * de su minimo (ABA-09), "fuera-de-fecha" si es de frecuencia y se pide antes
 * de que le toque (ABA-18); null si no hace falta.
 */
export function motivoParaJustificar(
  i: InsumoDelPedido,
  cantidad: number,
): "maximo" | "sugerido" | "minimo" | "fuera-de-fecha" | null {
  if (i.proximaEntrega) return cantidad > 0 ? "fuera-de-fecha" : null;
  if (pasaDelMaximo(i, cantidad)) return "maximo";
  if (i.normalHasta !== null && cantidad > i.normalHasta + 1e-9)
    return "sugerido";
  if (
    i.minimo !== null &&
    Math.max(0, i.existencia) + cantidad < i.minimo - 1e-9
  )
    return "minimo";
  return null;
}

/**
 * Cuanto le toca a cada sede cuando la bodega no alcanza (ABA-14): en
 * proporcion a lo que pidio, sin decimales, y las unidades que sobran del
 * redondeo para quien mas perdio. Si alcanza, a cada una lo suyo.
 */
export function repartir(disponible: number, pedidos: number[]): number[] {
  const total = pedidos.reduce((t, p) => t + p, 0);
  if (total <= disponible) return [...pedidos];
  const hay = Math.max(0, Math.floor(disponible));
  const exactos = pedidos.map((p) => (total > 0 ? (p * hay) / total : 0));
  const r = exactos.map((x) => Math.floor(x));
  let sobran = hay - r.reduce((t, x) => t + x, 0);
  const orden = exactos
    .map((x, i) => [x - Math.floor(x), i] as const)
    .sort((x, y) => y[0] - x[0]);
  for (const [, i] of orden) {
    if (sobran <= 0) break;
    r[i] = (r[i] ?? 0) + 1;
    sobran--;
  }
  return r;
}

export interface Revision {
  /** Cuantos insumos se piden (cantidad mayor que cero). */
  pedidos: number;
  /** Cuantos hay que justificar (pasan del maximo o se alejan de lo sugerido). */
  conExceso: number;
  /** Los que hay que justificar y no tienen justificacion. */
  faltanJustificar: string[];
  /** Los que tienen una cantidad que no es un numero. */
  invalidos: string[];
  /** Los manuales que se piden sin haber escrito lo que hay. */
  sinContar: string[];
  /** Los productRef que todavia piden algo: justificar o escribir lo que hay. */
  pendientes: Set<string>;
}

export function revisar(
  pedido: PedidoSugerido,
  ediciones: Ediciones,
): Revision {
  const r: Revision = {
    pedidos: 0,
    conExceso: 0,
    faltanJustificar: [],
    invalidos: [],
    sinContar: [],
    pendientes: new Set(),
  };
  for (const original of pedido.insumos) {
    const e = ediciones[original.productRef];
    const i = conConteo(original, e);
    const c = cantidadPedida(e, factorDeCompra(original));
    if (c === null) {
      r.invalidos.push(i.nombre);
      r.pendientes.add(i.productRef);
      continue;
    }
    // Manual sin contar: no se pide ni se justifica nada hasta escribir lo que hay.
    if (faltaContar(original, e)) {
      if (c > 0) {
        r.pedidos++;
        r.sinContar.push(i.nombre);
        r.pendientes.add(i.productRef);
      }
      continue;
    }
    if (c <= 0) {
      // No pedir algo que queda bajo su minimo tambien se justifica (ABA-09).
      if (motivoParaJustificar(i, c) === "minimo") {
        r.conExceso++;
        if (!e?.justificacion.trim()) {
          r.faltanJustificar.push(i.nombre);
          r.pendientes.add(i.productRef);
        }
      }
      continue;
    }
    r.pedidos++;
    if (motivoParaJustificar(i, c)) {
      r.conExceso++;
      if (!e?.justificacion.trim()) {
        r.faltanJustificar.push(i.nombre);
        r.pendientes.add(i.productRef);
      }
    }
  }
  return r;
}

/**
 * Por que un insumo necesita la atencion de la sede antes de confirmar
 * (rediseño del 12 nov 2026): la cantidad no es un numero, se pide un manual
 * sin haberlo contado, o hay que justificarlo. Null si esta listo. Es la misma
 * regla de {@link revisar}, dicha por insumo.
 */
export type Atencion =
  | "invalida"
  | "sin-contar"
  | "maximo"
  | "sugerido"
  | "minimo"
  | "fuera-de-fecha";

export function atencionDe(
  original: InsumoDelPedido,
  e: Edicion | undefined,
): Atencion | null {
  const c = cantidadPedida(e, factorDeCompra(original));
  if (c === null) return "invalida";
  if (faltaContar(original, e)) return c > 0 ? "sin-contar" : null;
  return motivoParaJustificar(conConteo(original, e), c);
}

/** Si lo que pedia atencion ya quedo resuelto: solo se resuelve lo que se justifica. */
export function atencionResuelta(
  atencion: Atencion,
  e: Edicion | undefined,
): boolean {
  if (atencion === "invalida" || atencion === "sin-contar") return false;
  return (e?.justificacion ?? "").trim() !== "";
}

/** Los productRef que necesitan atencion, en el orden del pedido. */
export function conAtencion(pedido: PedidoSugerido, ediciones: Ediciones): string[] {
  return pedido.insumos
    .filter((i) => atencionDe(i, ediciones[i.productRef]) !== null)
    .map((i) => i.productRef);
}

/** En cuantos insumos la sede pide algo distinto de lo sugerido. */
export function cambiosDeLaSede(pedido: PedidoSugerido, ediciones: Ediciones): number {
  let n = 0;
  for (const original of pedido.insumos) {
    const e = ediciones[original.productRef];
    const c = cantidadPedida(e, factorDeCompra(original));
    if (c === null || c !== Math.max(0, conConteo(original, e).sugerido)) n++;
  }
  return n;
}

/** Si la sede ya escribio un conteo valido de este insumo (cero tambien es contar). */
export function yaContado(e: Edicion | undefined): boolean {
  const n = numero(e?.contado);
  return n !== null && !Number.isNaN(n) && n >= 0;
}

/** Cuantos de los insumos que se cuentan a mano ya tienen conteo. */
export function avanceDelConteo(
  insumos: InsumoDelPedido[],
  ediciones: Ediciones,
): { total: number; contados: number; faltan: number } {
  const aContar = insumos.filter(seCuentaAMano);
  const contados = aContar.filter((i) => yaContado(ediciones[i.productRef])).length;
  return { total: aContar.length, contados, faltan: aContar.length - contados };
}

/**
 * Los botones − y + del conteo: de uno en uno y nunca por debajo de cero. Sin
 * conteo todavia, + deja 1 y − deja 0 (no tener nada tambien es un conteo).
 */
export function pasoDelConteo(actual: string | undefined, delta: number): string {
  const n = numero(actual);
  const base = n === null || Number.isNaN(n) ? 0 : n;
  const sinConteo = n === null || Number.isNaN(n);
  const nuevo = Math.max(0, sinConteo && delta < 0 ? 0 : base + delta);
  return String(Math.round(nuevo * 1000) / 1000).replace(".", ",");
}

const diaLargo = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

/**
 * El pedido con los insumos por frecuencia que la sede decidio pedir antes de
 * su fecha (ABA-18). Entran como un insumo mas, sin existencia ni sugerido:
 * lo unico que los marca es el dia en que les tocaba, y siempre se justifican.
 * El servidor vuelve a leer el nombre, la unidad y la fecha del maestro.
 */
export function conFueraDeFecha(
  pedido: PedidoSugerido,
  agregados: string[],
): PedidoSugerido {
  const elegidos = (pedido.fueraDeFecha ?? []).filter((f) =>
    agregados.includes(f.productRef),
  );
  if (elegidos.length === 0) return pedido;
  return {
    ...pedido,
    insumos: [...pedido.insumos, ...elegidos.map(insumoFueraDeFecha)],
  };
}

function insumoFueraDeFecha(f: FrecuenciaFueraDeFecha): InsumoDelPedido {
  return {
    productRef: f.productRef,
    nombre: f.nombre,
    unidad: f.unidad,
    estado: "PEDIR",
    existencia: 0,
    dias: null,
    seAcabaEl: null,
    necesitaSemana: 0,
    consumoDiario: 0,
    semanaAnterior: 0,
    mismaSemanaAnioAnterior: null,
    sugeridoBase: 0,
    sugerido: 0,
    tope: null,
    minimo: null,
    maximo: null,
    porLimite: false,
    normalHasta: null,
    trasladadoSemanaAnterior: 0,
    consumoPasaMaximo: false,
    contado: false,
    modalidad: "FRECUENCIA",
    detalle: `Se envía ${f.cadaCuanto}. La próxima entrega es el ${diaLargo(f.proximaEntrega)}.`,
    proximaEntrega: f.proximaEntrega,
  };
}

/** Las razones de un toque. Llenan la misma justificacion de texto que ya viaja al servidor. */
export const RAZONES_PARA_PEDIR_MAS = [
  "Evento en el centro comercial",
  "Temporada o festivo",
] as const;
export const RAZONES_PARA_PEDIR_MENOS = [
  "Cierre o remodelación",
  "Cambio de carta",
] as const;

/** Las cantidades solo aceptan numeros: digitos y un separador decimal. */
export function soloNumeros(v: string): string {
  const limpio = v.replace(/[^\d.,]/g, "");
  const corte = limpio.search(/[.,]/);
  if (corte === -1) return limpio;
  return limpio.slice(0, corte + 1) + limpio.slice(corte + 1).replace(/[.,]/g, "");
}

/** El pedido tal como lo recibe el backend: solo lo que se pide. */
export function armarPedido(
  pedido: PedidoSugerido,
  ediciones: Ediciones,
  nota: string,
  extraordinario = false,
): PedidoParaEnviar {
  return {
    extraordinario,
    sede: pedido.idalmacen,
    sedeName: pedido.sede,
    orderDate: pedido.fechaPedido,
    dataUntil: pedido.existenciaAl,
    note: nota.trim() || null,
    metodo: pedido.metodo,
    lines: pedido.insumos.flatMap((original) => {
      const e = ediciones[original.productRef];
      const i = conConteo(original, e);
      const c = cantidadPedida(e, factorDeCompra(original));
      if (c === null) return [];
      // Un manual sin contar y sin pedir no viaja: no se sabe que hay.
      if (c <= 0 && faltaContar(original, e)) return [];
      // Lo que no se pide no viaja, salvo que quede bajo su minimo: va con su justificacion.
      if (c <= 0 && motivoParaJustificar(i, c) !== "minimo") return [];
      return [
        {
          productRef: i.productRef,
          productName: i.nombre,
          unit: i.unidad,
          onHand: i.existencia,
          suggested: i.sugerido,
          requested: c,
          justification: motivoParaJustificar(i, c)
            ? e?.justificacion.trim() || null
            : null,
        },
      ];
    }),
  };
}

const DIA = 24 * 60 * 60 * 1000;

/**
 * La fecha de los datos del POS si ya son viejos (mas de 14 dias): el POS
 * conectado es una copia y pedir con eso sin saberlo es pedir a ciegas.
 */
export function datosViejos(
  pedido: PedidoSugerido,
  hoy: Date = new Date(),
): string | null {
  const dato = pedido.existenciaAl ?? pedido.ultimoTraslado;
  if (!dato) return null;
  const dias = (hoy.getTime() - new Date(`${dato}T12:00:00`).getTime()) / DIA;
  return dias > 14 ? dato : null;
}

/**
 * Lo que se deja escribir en un campo de cantidad: solo numeros, con una coma
 * (o punto) decimal y hasta tres decimales. Las sedes escribian «5 und» o
 * «2k» y eso dañaba la cuenta de bodega (Compras, reunion del 11 nov 2026):
 * las letras no entran. La unidad va escrita al lado del campo.
 */
export function soloCantidad(texto: string): string {
  const limpio = texto.replace(/[^\d.,]/g, "");
  const i = limpio.search(/[.,]/);
  if (i < 0) return limpio;
  const decimales = limpio.slice(i + 1).replace(/[.,]/g, "").slice(0, 3);
  return `${limpio.slice(0, i)},${decimales}`;
}

/** Igual que {@link soloCantidad}, sin decimales (dias, unidades enteras). */
export function soloEntero(texto: string): string {
  return texto.replace(/\D/g, "");
}
