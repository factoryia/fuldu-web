/**
 * Tienda > Pedidos > Crear pedido (Fase 3A): lo que devuelve el backend y como
 * se arma lo que se envia. El precio, la condicion, el tramo y el total los
 * calcula el servidor; aqui solo se guardan el cliente elegido, los productos y
 * las cantidades.
 */

export interface PanelCatalogItem {
  id: string;
  title: string;
  sku: string;
  /** Informativo: el que vale sale de la cotizacion. */
  priceCents: number;
  listPriceCents: number;
  stock: number | null;
  orderable: boolean;
  variantGroup: string | null;
  attributes: { name: string; value: string }[];
}

export interface PanelCatalogPage {
  items: PanelCatalogItem[];
  total: number;
  page: number;
  size: number;
}

export interface PanelQuoteLine {
  productId: string;
  title: string | null;
  quantity: number;
  listUnitPriceCents: number | null;
  unitPriceCents: number | null;
  lineDiscountCents: number | null;
  lineCents: number | null;
  priceSource: "LISTA" | "OFERTA_FIJA" | "PROMOCION" | null;
  promotionName: string | null;
  countsForCondition: boolean;
  issue: string | null;
}

export interface PanelQuoteIssue {
  code: string;
  message: string;
  missingCents: number | null;
}

export interface PanelQuote {
  customerId: string;
  customerName: string | null;
  customerType: string | null;
  segment: string;
  /** SUSPENDIDOS: la condicion aplica (precio, promociones y minimo) pero sin descuento por tramo. */
  benefits: "ACTIVOS" | "SUSPENDIDOS";
  lines: PanelQuoteLine[];
  subtotalCents: number;
  eligibleSubtotalCents: number;
  condition: { id: string; name: string; version: number; promotionPolicy: "SUMAN" | "EXCLUIDAS" } | null;
  tier: { name: string; discountBasisPoints: number; discountLabel: string } | null;
  minimumCents: number;
  missingCents: number;
  cartDiscountCents: number;
  shippingCents: number | null;
  totalCents: number;
  currency: string;
  orderable: boolean;
  issues: PanelQuoteIssue[];
  quoteToken: string | null;
  quotedAt: string;
  expiresAt: string | null;
  /**
   * Con el programa mayorista abierto, la modalidad que le da su importe a este carrito; null en un negocio sin el
   * programa. En DETAL es una venta normal: la condicion no descuenta nada.
   */
  salesMode?: "DETAL" | "MAYORISTA" | null;
  /** Lo que le falta para ser una compra mayorista; 0 si ya lo es o no hay programa. */
  wholesaleMissingCents?: number;
}

export interface LineaDelPedido {
  productId: string;
  title: string;
  sku: string;
  quantity: number;
  /** Informativo, del catalogo. */
  priceCents: number;
}

/** Las lineas como las pide el backend, en el orden en que se agregaron. */
export function itemsDe(lineas: LineaDelPedido[]): { productId: string; quantity: number }[] {
  return lineas.map((l) => ({ productId: l.productId, quantity: l.quantity }));
}

/** Agrega el producto, o suma una unidad si ya estaba. */
export function agregar(lineas: LineaDelPedido[], p: PanelCatalogItem, maxLineas = 50): LineaDelPedido[] {
  if (lineas.some((l) => l.productId === p.id)) {
    return lineas.map((l) => (l.productId === p.id ? { ...l, quantity: Math.min(999, l.quantity + 1) } : l));
  }
  if (lineas.length >= maxLineas) return lineas;
  return [...lineas, { productId: p.id, title: p.title, sku: p.sku, quantity: 1, priceCents: p.priceCents }];
}

/** Entre 1 y 999, como el backend; lo demas no cambia la cantidad. */
export function conCantidad(lineas: LineaDelPedido[], productId: string, texto: string): LineaDelPedido[] {
  const n = Number(texto);
  if (!Number.isInteger(n) || n < 1 || n > 999) return lineas;
  return lineas.map((l) => (l.productId === productId ? { ...l, quantity: n } : l));
}

/** "Talla: L, Color: Rojo" para distinguir variantes que se llaman parecido. */
export function variante(p: Pick<PanelCatalogItem, "attributes">): string | null {
  return p.attributes.length ? p.attributes.map((a) => `${a.name}: ${a.value}`).join(", ") : null;
}

/**
 * Una llave por intento de crear el pedido: la misma mientras se reintenta un
 * resultado incierto (un corte de red), otra despues de crearlo o de cambiar
 * el carrito. Asi un reintento nunca crea dos pedidos.
 */
export function llaveNueva(): string {
  const aleatorio =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "")
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  return `panel-${aleatorio}`.slice(0, 64);
}

/** Lo que dice la cotizacion sobre la condicion, en una frase para el equipo. */
export function condicionAplicada(q: PanelQuote): string {
  if (!q.condition) {
    return "Sin condicion comercial activa para este cliente: precio general con sus promociones, sin minimo ni descuento por tramo.";
  }
  if (q.benefits === "SUSPENDIDOS") {
    return `Condicion "${q.condition.name}" (v${q.condition.version}) con los beneficios suspendidos: mantiene su minimo y sus promociones, sin descuento por tramo.`;
  }
  const tramo = q.tier ? `tramo ${q.tier.name} (${q.tier.discountLabel})` : "sin tramo";
  return `Condicion "${q.condition.name}" (v${q.condition.version}), ${tramo}.`;
}
