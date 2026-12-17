import { lineasDePedido, type ItemCarrito } from "@/lib/tienda/carrito";
import type { PublicOrderCreated, PublicOrderInput } from "@/types";

/**
 * Pagar en la tienda publica con cotizacion (spec de promociones, F4, integrada
 * el 27 oct 2026). El navegador no calcula precios: pide la cotizacion, ensena
 * lo que dice el servidor y crea el pedido con su token, que cobra exactamente
 * eso. Si algo cambio entre medias, el servidor responde 409 TOTAL_CAMBIO con
 * la cotizacion de ahora y la pantalla la ensena para volver a confirmar.
 */

/** Como lo devuelve POST /api/tiendas/{slug}/pedidos/cotizacion. */
export interface LineaCotizada {
  productId: string;
  title: string | null;
  quantity: number;
  listUnitPriceCents: number | null;
  unitPriceCents: number | null;
  lineDiscountCents: number | null;
  lineCents: number | null;
  /** LISTA, OFERTA_FIJA o PROMOCION; null si no se puede pedir. */
  priceSource: string | null;
  promotion: {
    name: string;
    conditionsSummary: string;
    minQuantity: number | null;
    unitPriceCents: number;
    /** Si esta linea lleva ese precio (con cantidad minima, solo al alcanzarla). */
    applied: boolean;
  } | null;
  issue: { code: string; message: string; available: number | null } | null;
}

/**
 * La modalidad de la compra en un negocio con el programa mayorista abierto:
 * la decide el servidor por el valor del carrito. La pantalla solo la ensena.
 */
export interface CondicionesDeLaCompra {
  salesMode: "DETAL" | "MAYORISTA";
  wholesaleMinimumCents: number;
  eligibleSubtotalCents: number;
  /** Lo que falta para la compra mayorista; 0 si ya lo es. */
  missingForWholesaleCents: number;
  tier: string | null;
  /** En diezmilesimas: 250 = 2,5 %. */
  tierDiscountBps: number | null;
  /** Ya restado de totalCents. */
  wholesaleDiscountCents: number;
  nextTier: { name: string; discountBps: number; fromCents: number; missingCents: number } | null;
  /** Los medios con que se puede pagar esta compra; null = los de la tienda. Mayorista: solo WHATSAPP. */
  paymentMethods: string[] | null;
}

/** "2,5 %", "5 %". */
export function porcentajeLegible(bps: number): string {
  return `${(bps / 100).toLocaleString("es-CO", { maximumFractionDigits: 2 })} %`;
}

/** Si esa compra es mayorista segun el servidor. */
export function esCompraMayorista(c: Cotizacion | null | undefined): boolean {
  return c?.commercial?.salesMode === "MAYORISTA";
}

/** Si esa compra se puede pagar con ese medio (una mayorista: solo por QR o llave, que va por WhatsApp). */
export function sePuedePagarCon(c: Cotizacion | null | undefined, metodo: string): boolean {
  const permitidos = c?.commercial?.paymentMethods;
  return !permitidos || permitidos.includes(metodo);
}

export interface Cotizacion {
  lines: LineaCotizada[];
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  currency: string;
  /** Solo entonces viene el token. */
  orderable: boolean;
  quotedAt: string;
  quoteToken: string | null;
  expiresAt: string | null;
  /** Null o ausente si el negocio no tiene el programa mayorista abierto. */
  commercial?: CondicionesDeLaCompra | null;
}

type Fetch = typeof fetch;

const SIN_CONEXION = "No se pudo calcular el total. Revisa tu conexion e intenta de nuevo.";

/** Una llave por intento de pago: el mismo pedido si el navegador reintenta. */
export function nuevaLlave(): string {
  return crypto.randomUUID();
}

/** Lo que impide pedir, linea por linea, con el texto del servidor. */
export function problemasDe(c: Cotizacion): string[] {
  return c.lines.filter((l) => l.issue).map((l) => l.issue!.message);
}

export async function cotizarCarrito(
  slug: string,
  items: ItemCarrito[],
  pedir: Fetch = fetch,
): Promise<{ ok: true; cotizacion: Cotizacion } | { ok: false; mensaje: string }> {
  try {
    const respuesta = await pedir(`/api/tienda/${encodeURIComponent(slug)}/pedidos/cotizacion`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: lineasDePedido(items) }),
    });
    const cuerpo = (await respuesta.json().catch(() => ({}))) as Partial<Cotizacion> & { message?: string };
    if (!respuesta.ok || !Array.isArray(cuerpo.lines)) {
      return { ok: false, mensaje: cuerpo.message ?? SIN_CONEXION };
    }
    return { ok: true, cotizacion: cuerpo as Cotizacion };
  } catch {
    return { ok: false, mensaje: SIN_CONEXION };
  }
}

export type ResultadoDelPedido =
  | { tipo: "creado"; pedido: PublicOrderCreated }
  /** 409 TOTAL_CAMBIO: la cotizacion de ahora, para ensenarla y volver a confirmar. */
  | { tipo: "cambio"; cotizacion: Cotizacion; mensaje: string }
  /** recotizar: el token ya no sirve (400 COTIZACION_INVALIDA); hay que pedir otro. */
  | { tipo: "error"; mensaje: string; recotizar: boolean };

/**
 * Crea el pedido con el token de la cotizacion. Mandar otra vez la misma llave
 * con lo mismo devuelve el pedido ya creado: un reintento no cobra dos veces.
 */
export async function pedirCotizado(
  slug: string,
  pedido: Omit<PublicOrderInput, "quoteToken" | "idempotencyKey">,
  cotizacion: Cotizacion,
  llave: string,
  pedir: Fetch = fetch,
): Promise<ResultadoDelPedido> {
  if (!cotizacion.orderable || !cotizacion.quoteToken) {
    return { tipo: "error", mensaje: problemasDe(cotizacion)[0] ?? "Este carrito no se puede pedir.", recotizar: false };
  }
  try {
    const respuesta = await pedir(`/api/tienda/${encodeURIComponent(slug)}/pedidos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...pedido,
        quoteToken: cotizacion.quoteToken,
        idempotencyKey: llave,
        // El total que se le enseno: el servidor lo compara con el suyo antes de crear el pedido.
        expectedTotalCents: cotizacion.totalCents,
      }),
    });
    const cuerpo = (await respuesta.json().catch(() => ({}))) as Record<string, unknown>;
    const mensaje = typeof cuerpo.message === "string" ? cuerpo.message : undefined;

    if (respuesta.status === 409 && cuerpo.error === "TOTAL_CAMBIO" && cuerpo.quote) {
      const nueva = cuerpo.quote as Cotizacion;
      return {
        tipo: "cambio",
        cotizacion: nueva,
        mensaje:
          esCompraMayorista(nueva) && !esCompraMayorista(cotizacion)
            ? "Tu pedido alcanza las condiciones de compra mayorista. Revisa el total y como se paga."
            : "Los precios o la disponibilidad cambiaron. Revisa el total y vuelve a confirmar.",
      };
    }
    if (!respuesta.ok) {
      return {
        tipo: "error",
        mensaje: mensaje ?? "No se pudo crear el pedido. Intenta de nuevo o pide por WhatsApp.",
        recotizar: cuerpo.error === "COTIZACION_INVALIDA",
      };
    }
    return { tipo: "creado", pedido: cuerpo as unknown as PublicOrderCreated };
  } catch {
    return {
      tipo: "error",
      mensaje: "No se pudo crear el pedido. Revisa tu conexion e intenta de nuevo.",
      recotizar: false,
    };
  }
}
