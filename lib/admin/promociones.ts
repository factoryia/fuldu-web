import { formatCop } from "@/lib/format";
import { centavos } from "@/lib/precio-del-formulario";

/**
 * Tienda > Promociones (V270): los tipos de la API y lo que no es pantalla
 * (la seleccion masiva, las etiquetas, lo que va al servidor). Aqui y no junto
 * a los componentes: un modulo "use client" no se puede llamar desde el
 * servidor, y esto no tiene nada de cliente.
 *
 * El backend es la autoridad: aqui solo se lee lo escrito y se arma la
 * peticion. Rangos, fechas, cruces y a quien se aplica los decide el servidor.
 */

// ------------------------------------------------------------------ tipos

export type TipoDeDescuento = "PORCENTAJE" | "IMPORTE_POR_UNIDAD";
export type EstadoDePromocion = "SCHEDULED" | "ACTIVE" | "EXPIRED" | "DISABLED";

export interface PromotionAudience {
  all: boolean;
  typeIds: string[];
  typeNames: string[];
  untyped: boolean;
  newCustomers: boolean;
  hasRecipients: boolean;
}

export interface Promotion {
  id: string;
  name: string;
  description: string;
  type: TipoDeDescuento;
  percent: number | null;
  amountCents: number | null;
  minQuantity: number | null;
  startsOn: string | null;
  endsOn: string | null;
  active: boolean;
  status: EstadoDePromocion;
  audience: PromotionAudience;
  productCount: number;
  /** Si el negocio acepto las condiciones de la version actual. */
  accepted: boolean;
  version: string;
  updatedAt: string;
}

export interface PromotionProduct {
  id: string;
  title: string;
  sku: string;
  imageUrl: string | null;
  priceCents: number;
  promotionPriceCents: number | null;
  state: { state: string; suspension: string | null; invalidity: string | null };
}

export interface CustomerTypeOption {
  id: string;
  name: string;
}

export interface PromotionDetail {
  promotion: Promotion;
  customerTypes: CustomerTypeOption[];
  products: PromotionProduct[];
  warnings: string[];
}

export interface PromotionOptions {
  customerTypes: CustomerTypeOption[];
  categories: string[];
  brands: string[];
  /** Si el negocio puede activar promociones (modulo Tienda, sin tienda externa ni sitio viejo). */
  available: boolean;
  blocks: string[];
}

export interface OtherPromotion {
  id: string;
  own: boolean;
  name: string;
  active: boolean;
  startsOn: string | null;
  endsOn: string | null;
  audienceAll: boolean;
  overlaps: boolean;
}

export interface CatalogItem {
  id: string;
  title: string;
  sku: string;
  imageUrl: string | null;
  category: string | null;
  brand: string | null;
  priceCents: number;
  salePriceCents: number | null;
  published: boolean;
  stock: number | null;
  promotions: OtherPromotion[];
}

export interface CatalogPage {
  items: CatalogItem[];
  total: number;
  page: number;
  size: number;
}

export type FiltroDePromocion = "ALL" | "WITH" | "WITHOUT";
export type Disponibilidad = "ALL" | "PUBLISHED" | "HIDDEN" | "IN_STOCK" | "OUT_OF_STOCK";

export interface CatalogFilters {
  q?: string;
  category?: string;
  brand?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
  promotion?: FiltroDePromocion;
  availability?: Disponibilidad;
}

export type ClaseDeRevision = "FREE" | "COMPATIBLE" | "CONFLICT" | "NOT_APPLICABLE";

export interface ReviewRow {
  productId: string;
  title: string;
  sku: string;
  imageUrl: string | null;
  priceCents: number;
  kind: ClaseDeRevision;
  isNew: boolean;
  reason: string | null;
  others: OtherPromotion[];
}

export interface Replacement {
  promotionId: string;
  productId: string;
}

export interface PromotionReview {
  review: string;
  version: string;
  requiresDecision: boolean;
  counts: { total: number; free: number; compatible: number; conflicting: number; notApplicable: number };
  rows: ReviewRow[];
  replacements: Replacement[];
  warnings: string[];
}

export interface PromotionInput {
  name: string;
  description: string;
  type: TipoDeDescuento;
  percent: number | null;
  amountCents: number | null;
  minQuantity: number | null;
  startsOn: string | null;
  endsOn: string | null;
  active: boolean;
  audience: { all: boolean; typeIds: string[]; untyped: boolean; newCustomers: boolean };
  acceptance: { accepted: boolean; version: string | null } | null;
}

export interface ProductSelection {
  productIds?: string[];
  allMatching?: boolean;
  filters?: CatalogFilters;
  excludedIds?: string[];
}

export interface PromotionChange {
  promotion?: PromotionInput;
  add?: ProductSelection;
  remove?: string[];
  active?: boolean;
}

export type DecisionDeConflictos = "EXCLUDE" | "REPLACE";

export interface PromotionResolution {
  conflicts: DecisionDeConflictos | null;
  excludeCompatible: boolean;
  excludeNotApplicable: boolean;
  replacements: Replacement[];
  review: string;
}

export interface PromotionSaveResult {
  promotion: PromotionDetail;
  added: number;
  removed: number;
  excluded: number;
  replaced: number;
}

// --------------------------------------------------------- seleccion masiva

/**
 * Productos elegidos en el selector: por id, o "todos los que coinciden con
 * los filtros" menos los que se desmarcaron (el servidor resuelve cuales son,
 * en todas las paginas). Como la seleccion de Tienda > Clientes.
 */
export type SeleccionDeProductos =
  | { modo: "ids"; ids: ReadonlySet<string> }
  | { modo: "todos"; filtros: CatalogFilters; total: number; excluidos: ReadonlySet<string> };

export const NINGUNO: SeleccionDeProductos = { modo: "ids", ids: new Set() };

export function estaElegido(s: SeleccionDeProductos, id: string): boolean {
  return s.modo === "ids" ? s.ids.has(id) : !s.excluidos.has(id);
}

export function alternar(s: SeleccionDeProductos, id: string): SeleccionDeProductos {
  if (s.modo === "ids") {
    const ids = new Set(s.ids);
    if (ids.has(id)) ids.delete(id);
    else ids.add(id);
    return { modo: "ids", ids };
  }
  const excluidos = new Set(s.excluidos);
  if (excluidos.has(id)) excluidos.delete(id);
  else excluidos.add(id);
  return { ...s, excluidos };
}

export function alternarPagina(s: SeleccionDeProductos, idsDeLaPagina: readonly string[], marcar: boolean): SeleccionDeProductos {
  if (s.modo === "ids") {
    const ids = new Set(s.ids);
    for (const id of idsDeLaPagina) {
      if (marcar) ids.add(id);
      else ids.delete(id);
    }
    return { modo: "ids", ids };
  }
  const excluidos = new Set(s.excluidos);
  for (const id of idsDeLaPagina) {
    if (marcar) excluidos.delete(id);
    else excluidos.add(id);
  }
  return { ...s, excluidos };
}

export function estadoDeLaPagina(s: SeleccionDeProductos, idsDeLaPagina: readonly string[]) {
  const marcados = idsDeLaPagina.filter((id) => estaElegido(s, id)).length;
  return {
    todos: idsDeLaPagina.length > 0 && marcados === idsDeLaPagina.length,
    algunos: marcados > 0 && marcados < idsDeLaPagina.length,
  };
}

/** Todos los que coinciden con estos filtros (en cualquier pagina). */
export function todosLosFiltrados(filtros: CatalogFilters, total: number): SeleccionDeProductos {
  return { modo: "todos", filtros: { ...filtros }, total, excluidos: new Set() };
}

export function cuantosElegidos(s: SeleccionDeProductos): number {
  return s.modo === "ids" ? s.ids.size : Math.max(0, s.total - s.excluidos.size);
}

/** Lo que va al servidor; null si no hay nada elegido. */
export function solicitudDeSeleccion(s: SeleccionDeProductos): ProductSelection | null {
  if (cuantosElegidos(s) === 0) return null;
  return s.modo === "ids"
    ? { productIds: [...s.ids] }
    : { allMatching: true, filters: { ...s.filtros }, excludedIds: [...s.excluidos] };
}

/** Una clave estable de los filtros: si cambia, "todos los filtrados" serian otros productos. */
export function claveDeFiltros(f: CatalogFilters): string {
  const limpio = Object.entries(f)
    .filter(([, v]) => v !== undefined && v !== null && v !== "" && v !== "ALL")
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify(limpio);
}

/** Pesos escritos ("20.000") a centavos para el filtro de precio; vacio o ilegible, sin filtro. */
export function pesosDelFiltro(texto: string): number | undefined {
  const leido = centavos(texto);
  return leido === "invalido" || leido === null ? undefined : leido;
}

// ------------------------------------------------------------- formulario

/** La promocion como se escribe en el formulario. */
export interface BorradorDePromocion {
  nombre: string;
  descripcion: string;
  tipo: TipoDeDescuento;
  /** Porcentaje entero, o el descuento por unidad en pesos ("2.000"). */
  valor: string;
  minima: string;
  desde: string;
  hasta: string;
  activa: boolean;
  paraTodos: boolean;
  tipos: string[];
  sinTipo: boolean;
  nuevos: boolean;
}

export function borradorNuevo(): BorradorDePromocion {
  return {
    nombre: "",
    descripcion: "",
    tipo: "PORCENTAJE",
    valor: "",
    minima: "",
    desde: "",
    hasta: "",
    activa: true,
    paraTodos: true,
    tipos: [],
    sinTipo: false,
    nuevos: false,
  };
}

export function borradorDe(p: Promotion): BorradorDePromocion {
  return {
    nombre: p.name,
    descripcion: p.description,
    tipo: p.type,
    valor:
      p.type === "PORCENTAJE"
        ? String(p.percent ?? "")
        : p.amountCents == null
          ? ""
          : new Intl.NumberFormat("es-CO").format(p.amountCents / 100),
    minima: p.minQuantity == null ? "" : String(p.minQuantity),
    desde: p.startsOn ?? "",
    hasta: p.endsOn ?? "",
    activa: p.active,
    paraTodos: p.audience.all,
    tipos: [...p.audience.typeIds],
    sinTipo: p.audience.untyped,
    nuevos: p.audience.newCustomers,
  };
}

/**
 * La promocion para el servidor, o por que no se puede leer lo escrito. Los
 * rangos y lo demas los valida el backend.
 *
 * @param version la de la revision, si el negocio acepto sus condiciones
 */
export function promocionDelBorrador(b: BorradorDePromocion, aceptoVersion: string | null): PromotionInput | string {
  if (b.nombre.trim() === "") return "Ponle un nombre a la promocion";
  if (b.descripcion.trim() === "") return "Escribe la descripcion que vera el cliente";
  let percent: number | null = null;
  let amountCents: number | null = null;
  if (b.tipo === "PORCENTAJE") {
    if (!/^\d+$/.test(b.valor.trim())) return "Escribe el porcentaje como un numero entero, por ejemplo 20";
    percent = Number(b.valor.trim());
  } else {
    const leido = centavos(b.valor);
    if (leido === "invalido" || leido === null) return "Escribe el descuento por unidad, por ejemplo 2.000";
    amountCents = leido;
  }
  let minQuantity: number | null = null;
  if (b.minima.trim() !== "") {
    if (!/^\d+$/.test(b.minima.trim())) return "La cantidad minima es un numero entero, o dejala vacia";
    minQuantity = Number(b.minima.trim());
  }
  if (!b.paraTodos && b.tipos.length === 0 && !b.sinTipo && !b.nuevos) {
    return "Elige al menos un tipo de cliente, los clientes sin tipo o los nuevos, o deja la promocion para todos";
  }
  return {
    name: b.nombre.trim(),
    description: b.descripcion.trim(),
    type: b.tipo,
    percent,
    amountCents,
    minQuantity,
    startsOn: b.desde || null,
    endsOn: b.hasta || null,
    active: b.activa,
    audience: b.paraTodos
      ? { all: true, typeIds: [], untyped: false, newCustomers: false }
      : { all: false, typeIds: [...b.tipos], untyped: b.sinTipo, newCustomers: b.nuevos },
    acceptance: aceptoVersion ? { accepted: true, version: aceptoVersion } : null,
  };
}

// ---------------------------------------------------------------- decision

/** Lo que el administrador elige en la revision. */
export interface Eleccion {
  conflictos: DecisionDeConflictos | null;
  excluirCompatibles: boolean;
  excluirNoAplicables: boolean;
}

export function eleccionInicial(): Eleccion {
  return { conflictos: null, excluirCompatibles: false, excluirNoAplicables: true };
}

export function resolucionDe(r: PromotionReview, e: Eleccion): PromotionResolution {
  return {
    conflicts: r.counts.conflicting > 0 ? e.conflictos : null,
    excludeCompatible: e.excluirCompatibles,
    excludeNotApplicable: e.excluirNoAplicables,
    replacements: e.conflictos === "REPLACE" ? r.replacements : [],
    review: r.review,
  };
}

/** Lo que va a pasar si se confirma, en numeros. */
export function resultadoEsperado(r: PromotionReview, e: Eleccion) {
  const cruzadas = r.rows.filter((f) => f.kind === "CONFLICT");
  const compatibles = r.rows.filter((f) => f.kind === "COMPATIBLE");
  const noAplicablesNuevos = r.rows.filter((f) => f.kind === "NOT_APPLICABLE" && f.isNew);
  let fuera = 0;
  if (e.conflictos === "EXCLUDE") fuera += cruzadas.length;
  if (e.excluirCompatibles) fuera += compatibles.length;
  if (e.excluirNoAplicables) fuera += noAplicablesNuevos.length;
  const reemplazos = e.conflictos === "REPLACE" ? r.replacements.length : 0;
  return { conPromocion: Math.max(0, r.counts.total - fuera), fuera, reemplazos };
}

/** Si ya se puede confirmar: con cruces en una promocion activa hay que elegir A o B. */
export function faltaDecidir(r: PromotionReview, e: Eleccion): boolean {
  return r.requiresDecision && e.conflictos === null;
}

// --------------------------------------------------------------- etiquetas

export const ESTADOS: Record<EstadoDePromocion, { etiqueta: string; tono: "success" | "warning" | "neutral" | "danger" }> = {
  SCHEDULED: { etiqueta: "Programada", tono: "warning" },
  ACTIVE: { etiqueta: "Vigente", tono: "success" },
  EXPIRED: { etiqueta: "Vencida", tono: "neutral" },
  DISABLED: { etiqueta: "Desactivada", tono: "danger" },
};

/** "20 %" o "$2.000 por unidad", y la cantidad minima si la hay. */
export function condiciones(p: Pick<Promotion, "type" | "percent" | "amountCents" | "minQuantity">): string {
  const valor =
    p.type === "PORCENTAJE" ? `${p.percent ?? "?"} %` : `${formatCop(p.amountCents ?? 0)} por unidad`;
  return p.minQuantity ? `${valor} desde ${p.minQuantity} unidades` : valor;
}

/** "Del 1 nov 2026 al 30 nov 2026", "Desde el ...", "Hasta el ...", "Sin fechas". */
export function vigencia(desde: string | null, hasta: string | null): string {
  const f = (d: string) =>
    new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
      new Date(`${d}T00:00:00Z`),
    );
  if (desde && hasta) return `Del ${f(desde)} al ${f(hasta)}`;
  if (desde) return `Desde el ${f(desde)}`;
  if (hasta) return `Hasta el ${f(hasta)}`;
  return "Sin fechas";
}

/** A quienes va, en palabras. */
export function quienes(a: Pick<PromotionAudience, "all" | "typeNames" | "untyped" | "newCustomers" | "hasRecipients">): string {
  if (a.all) return "Todos los clientes";
  if (!a.hasRecipients) return "Sin destinatarios";
  const partes = [...a.typeNames];
  if (a.untyped) partes.push("Sin tipo (ya compraron)");
  if (a.newCustomers) partes.push("Clientes nuevos");
  return partes.join(", ");
}

/** El estado de la promocion en un producto, en palabras. */
export function estadoEnElProducto(s: PromotionProduct["state"]): string {
  switch (s.state) {
    case "VIGENTE":
      return "Se aplica";
    case "PROGRAMADA":
      return "Programada";
    case "VENCIDA":
      return "Vencida";
    case "INACTIVA":
      return "Desactivada";
    case "INVALIDA":
      return s.invalidity === "NO_REBAJA"
        ? "No rebaja el precio"
        : s.invalidity === "SIN_PRECIO_DE_LISTA"
          ? "Sin precio de lista"
          : "Deja el precio en cero";
    case "SUSPENDIDA":
      switch (s.suspension) {
        case "OFERTA_FIJA":
          return "Suspendida: tiene precio de oferta";
        case "SIN_CONFIRMACION":
          return "Suspendida: faltan aceptar las condiciones";
        case "TIENDA_EXTERNA":
          return "Suspendida: hay una tienda externa";
        case "SITIO_CON_IA":
          return "Suspendida: el sitio no cotiza con fuldu";
        default:
          return "Suspendida: el modulo Tienda esta apagado";
      }
    default:
      return s.state;
  }
}

/** La otra promocion de un producto, para la revision y el selector. */
export function otraPromocion(o: OtherPromotion): string {
  const origen = o.own ? "propia del producto" : "de Promociones";
  const a = o.audienceAll ? "para todos" : "para algunos clientes";
  return `${o.name} (${origen}, ${a}, ${vigencia(o.startsOn, o.endsOn).toLowerCase()})`;
}
