/**
 * Tienda > Condiciones comerciales (Fase 2, V296): los tipos que devuelve el
 * backend y como se pasa del formulario a lo que se envia.
 *
 * Los montos viajan en centavos y los porcentajes en centesimas de punto
 * (250 = 2,5 %), como los guarda el backend. Lo escrito se convierte con
 * enteros: "2,5" son 250, nunca 2.5 * 100. El backend vuelve a validar todo:
 * esto solo evita enviar lo que ya se sabe que no vale.
 */

export type ModoDePrecio = "GENERAL" | "LISTA_PROPIA" | "AJUSTE";
export type PoliticaDePromociones = "SUMAN" | "EXCLUIDAS";

export interface CommercialConditionTier {
  name: string;
  fromCents: number;
  discountBasisPoints: number;
  discountLabel?: string;
}

export interface CommercialCondition {
  id: string;
  name: string;
  description: string | null;
  audience: "TODOS" | "SEGMENTADA";
  customerTypeIds: string[];
  includeUntyped: boolean;
  includeNew: boolean;
  priceMode: ModoDePrecio;
  priceModeAvailable: boolean;
  priceAdjustmentBasisPoints: number | null;
  initialMinimumCents: number;
  repurchaseMinimumCents: number;
  tiers: CommercialConditionTier[];
  promotionPolicy: PoliticaDePromociones;
  priority: number;
  active: boolean;
  startsOn: string | null;
  endsOn: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface CommercialConditionRequest {
  name: string;
  description: string | null;
  audience: "TODOS" | "SEGMENTADA";
  customerTypeIds: string[];
  includeUntyped: boolean;
  includeNew: boolean;
  priceMode: ModoDePrecio;
  priceAdjustmentBasisPoints: number | null;
  initialMinimumCents: number;
  repurchaseMinimumCents: number;
  tiers: CommercialConditionTier[];
  promotionPolicy: PoliticaDePromociones;
  priority: number;
  active: boolean;
  startsOn: string | null;
  endsOn: string | null;
}

export interface CustomerTypeOption {
  id: string;
  name: string;
}

export interface CommercialConditionPreview {
  buyer: string;
  buyerType: string | null;
  conditionId: string | null;
  conditionName: string | null;
  conditionVersion: number | null;
  subtotalCents: number;
  eligibleSubtotalCents: number;
  minimumCents: number;
  missingCents: number;
  tier: CommercialConditionTier | null;
  cartDiscountCents: number;
  totalCents: number;
  orderable: boolean;
  issues: string[];
  currency: string;
}

export const POLITICAS: Record<PoliticaDePromociones, { etiqueta: string; detalle: string }> = {
  EXCLUIDAS: {
    etiqueta: "No se suman",
    detalle:
      "Los productos con oferta o promocion se cobran con su descuento, pero no cuentan para el minimo ni para el tramo, ni reciben el descuento del tramo.",
  },
  SUMAN: {
    etiqueta: "Se suman",
    detalle:
      "Primero se aplican las ofertas y promociones de cada producto; despues todo lo que se cobra cuenta para el minimo y el tramo, y su descuento va sobre ese total.",
  },
};

/** Un tramo como se escribe: en pesos y en porcentaje. */
export interface TramoEscrito {
  name: string;
  desde: string;
  porcentaje: string;
}

export interface BorradorDeCondicion {
  name: string;
  description: string;
  paraTodos: boolean;
  tipos: string[];
  sinTipo: boolean;
  nuevos: boolean;
  minimoInicial: string;
  minimoRecompra: string;
  tramos: TramoEscrito[];
  politica: PoliticaDePromociones;
  prioridad: string;
  desde: string;
  hasta: string;
  /** El precio base guardado: el panel solo crea GENERAL, pero no cambia en silencio otro que ya exista. */
  modo: ModoDePrecio;
  ajuste: number | null;
}

export function borradorVacio(): BorradorDeCondicion {
  return {
    name: "",
    description: "",
    paraTodos: false,
    tipos: [],
    sinTipo: false,
    nuevos: false,
    minimoInicial: "",
    minimoRecompra: "",
    tramos: [],
    politica: "EXCLUIDAS",
    prioridad: "100",
    desde: "",
    hasta: "",
    modo: "GENERAL",
    ajuste: null,
  };
}

export function borradorDe(c: CommercialCondition): BorradorDeCondicion {
  return {
    name: c.name,
    description: c.description ?? "",
    paraTodos: c.audience === "TODOS",
    tipos: c.customerTypeIds,
    sinTipo: c.includeUntyped,
    nuevos: c.includeNew,
    minimoInicial: pesosEscritos(c.initialMinimumCents),
    minimoRecompra: pesosEscritos(c.repurchaseMinimumCents),
    tramos: c.tiers.map((t) => ({
      name: t.name,
      desde: pesosEscritos(t.fromCents),
      porcentaje: porcentajeEscrito(t.discountBasisPoints),
    })),
    politica: c.promotionPolicy,
    prioridad: String(c.priority),
    desde: c.startsOn ?? "",
    hasta: c.endsOn ?? "",
    modo: c.priceMode,
    ajuste: c.priceAdjustmentBasisPoints,
  };
}

/** "850.000" o "$ 850000" -> 85000000 centavos; null si no es un monto entero en pesos. */
export function centavosDe(pesos: string): number | null {
  const limpio = pesos.replace(/[$\s.]/g, "");
  if (limpio === "") return 0;
  if (!/^\d{1,13}$/.test(limpio)) return null;
  return Number(limpio) * 100;
}

/** 85000000 -> "850.000" (lo que se ve al editar). */
export function pesosEscritos(cents: number): string {
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(Math.round(cents / 100));
}

/** "2,5" o "2.5" -> 250; "5" -> 500; null si no es un porcentaje de 0 a 100 con hasta dos decimales. */
export function centesimasDe(porcentaje: string): number | null {
  const limpio = porcentaje.replace(/\s|%/g, "").replace(",", ".");
  const m = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(limpio);
  if (!m) return null;
  const entero = Number(m[1]);
  const decimales = Number((m[2] ?? "").padEnd(2, "0"));
  const bp = entero * 100 + decimales;
  return bp > 10_000 ? null : bp;
}

/** 250 -> "2,5". */
export function porcentajeEscrito(bp: number): string {
  const entero = Math.floor(bp / 100);
  const resto = bp % 100;
  if (resto === 0) return String(entero);
  return `${entero},${resto % 10 === 0 ? resto / 10 : String(resto).padStart(2, "0")}`;
}

/**
 * Lo que se envia, o el primer problema en palabras de la pantalla. La
 * condicion nueva nace inactiva: activarla es otro paso (y otro permiso).
 */
export function solicitudDe(b: BorradorDeCondicion, activa: boolean): CommercialConditionRequest | string {
  if (!b.name.trim()) return "Escribe un nombre para la condicion.";
  if (!b.paraTodos && b.tipos.length === 0 && !b.sinTipo && !b.nuevos) {
    return "Elige al menos un tipo de cliente, los clientes sin tipo, los nuevos, o todos.";
  }
  const minimoInicial = centavosDe(b.minimoInicial);
  const minimoRecompra = centavosDe(b.minimoRecompra);
  if (minimoInicial === null || minimoRecompra === null) return "Los minimos van en pesos, sin decimales.";
  const tramos: CommercialConditionTier[] = [];
  for (const t of b.tramos) {
    if (!t.name.trim()) return "Cada tramo lleva un nombre.";
    const desde = centavosDe(t.desde);
    if (desde === null) return `El monto del tramo ${t.name} va en pesos, sin decimales.`;
    const bp = centesimasDe(t.porcentaje);
    if (bp === null) return `El descuento del tramo ${t.name} va de 0 a 100 %, con hasta dos decimales.`;
    tramos.push({ name: t.name.trim(), fromCents: desde, discountBasisPoints: bp });
  }
  const prioridad = Number(b.prioridad);
  if (!Number.isInteger(prioridad) || prioridad < 1 || prioridad > 1000) return "La prioridad va de 1 a 1000.";
  if (b.desde && b.hasta && b.desde > b.hasta) return "La fecha de inicio no puede ser posterior a la de fin.";
  return {
    name: b.name.trim(),
    description: b.description.trim() || null,
    audience: b.paraTodos ? "TODOS" : "SEGMENTADA",
    customerTypeIds: b.paraTodos ? [] : b.tipos,
    includeUntyped: !b.paraTodos && b.sinTipo,
    includeNew: !b.paraTodos && b.nuevos,
    priceMode: b.modo,
    priceAdjustmentBasisPoints: b.modo === "AJUSTE" ? b.ajuste : null,
    initialMinimumCents: minimoInicial,
    repurchaseMinimumCents: minimoRecompra,
    tiers: tramos,
    promotionPolicy: b.politica,
    priority: prioridad,
    active: activa,
    startsOn: b.desde || null,
    endsOn: b.hasta || null,
  };
}

/** "Mayorista, Detal" / "Todos los clientes" / con los segmentos. */
export function paraQuienes(c: CommercialCondition, tipos: CustomerTypeOption[]): string {
  if (c.audience === "TODOS") return "Todos los clientes";
  const nombres = c.customerTypeIds.map((id) => tipos.find((t) => t.id === id)?.name ?? "Tipo borrado");
  if (c.includeUntyped) nombres.push("Sin tipo");
  if (c.includeNew) nombres.push("Nuevos");
  return nombres.length ? nombres.join(", ") : "Nadie (se borro su tipo)";
}
