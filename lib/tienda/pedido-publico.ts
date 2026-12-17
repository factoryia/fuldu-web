import { isIP } from "node:net";

import { alBackend } from "@/lib/al-backend";

import type { OrderPaymentMethod, PublicOrderInput } from "@/types";

/**
 * Lo que las rutas de la tienda publica `/t/<slug>` revisan antes de reenviar
 * al backend: la forma, nunca el precio. El precio y el total los decide el
 * servidor con los productos de mezzi; con una cotizacion, exactamente lo
 * cotizado (spec de promociones, F4, integrada el 27 oct 2026).
 *
 * Aqui y no en los route.ts: un archivo de ruta solo puede exportar los
 * metodos HTTP.
 */

const METODOS: OrderPaymentMethod[] = ["WOMPI", "BOLD", "WHATSAPP"];

/** El backend acepta hasta 50 lineas; el token, hasta 64 KB. */
const MAX_LINEAS = 50;
const MAX_TOKEN = 65_536;
const LLAVE = /^[A-Za-z0-9_-]{16,64}$/;

const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export type LineaPedida = { productId: string; quantity: number };

/** Las lineas del carrito: id y cantidad, nada mas. */
export function validarLineas(crudo: unknown): LineaPedida[] | string {
  const items = Array.isArray(crudo)
    ? crudo
        .map((i) => {
          const it = (i ?? {}) as Record<string, unknown>;
          const productId = texto(it.productId);
          const quantity = Number(it.quantity);
          return productId && Number.isInteger(quantity) && quantity > 0 ? { productId, quantity } : null;
        })
        .filter((i): i is LineaPedida => i !== null)
    : [];
  if (items.length === 0) return "El pedido no tiene productos";
  if (items.length > MAX_LINEAS) return `Un pedido lleva hasta ${MAX_LINEAS} lineas`;
  return items;
}

/** El pedido que se reenvia, con la cotizacion y su llave si vienen. */
export function validarPedido(cuerpo: unknown): PublicOrderInput | string {
  if (!cuerpo || typeof cuerpo !== "object") return "Pedido vacio";
  const c = cuerpo as Record<string, unknown>;

  const items = validarLineas(c.items);
  if (typeof items === "string") return items;

  const cl = (c.customer ?? {}) as Record<string, unknown>;
  const name = texto(cl.name);
  const phone = texto(cl.phone);
  if (!name) return "Falta el nombre";
  if (!phone) return "Falta el telefono";

  const paymentMethod = texto(c.paymentMethod) as OrderPaymentMethod;
  if (!METODOS.includes(paymentMethod)) return "Metodo de pago no valido";

  // Sin token es el pedido de siempre (LEGADO). Con token hace falta la llave:
  // es la que hace que un reintento devuelva el mismo pedido y no otro.
  const quoteToken = texto(c.quoteToken);
  const idempotencyKey = texto(c.idempotencyKey);
  if (quoteToken.length > MAX_TOKEN) return "Cotizacion no valida";
  if (idempotencyKey && !LLAVE.test(idempotencyKey)) return "Llave del pedido no valida";
  if (quoteToken && !idempotencyKey) return "Falta la llave del pedido";

  // El total que vio el cliente (programa mayorista abierto): un entero en centavos o nada. El servidor lo
  // compara con el suyo; nunca cobra este numero.
  const esperado = c.expectedTotalCents;
  const hayEsperado = esperado !== undefined && esperado !== null;
  if (hayEsperado && (typeof esperado !== "number" || !Number.isSafeInteger(esperado) || esperado < 0)) {
    return "Total del pedido no valido";
  }

  const opcional = (v: unknown) => texto(v) || undefined;
  return {
    items,
    customer: {
      name,
      phone,
      email: opcional(cl.email),
      address: opcional(cl.address),
      notes: opcional(cl.notes),
    },
    paymentMethod,
    ...(quoteToken ? { quoteToken } : {}),
    ...(idempotencyKey ? { idempotencyKey } : {}),
    ...(hayEsperado ? { expectedTotalCents: esperado as number } : {}),
  };
}

/**
 * La IP del comprador, tal como la puso Caddy, para que el backend limite las
 * cotizaciones por cliente y no por el contenedor del frontend (27 oct 2026).
 *
 * A este servidor solo le llega Caddy (deploy/frontend.compose.yml no publica
 * el puerto) y Caddy no tiene trusted_proxies: reemplaza el X-Forwarded-For que
 * mande el navegador por la direccion de la conexion. Vale la entrada de mas a
 * la derecha, la que puso Caddy, y solo si es una IP; X-Real-IP y cualquier
 * otra cabecera del navegador no se leen. Null si no hay una IP valida: el
 * backend no inventa una y solo aplica su cupo general.
 *
 * El backend vuelve a validar: la cabecera solo cuenta porque esta conexion es
 * interna (RequestOriginFilter.ipConfiable).
 */
export function ipDelCliente(request: Request): string | null {
  const reenviada = request.headers.get("x-forwarded-for");
  if (!reenviada || reenviada.length > 2048) return null;
  const saltos = reenviada.split(",");
  const ultima = saltos[saltos.length - 1]!.trim();
  return isIP(ultima) ? ultima : null;
}

/**
 * POST al backend y la respuesta tal cual (estado y JSON): el 409 TOTAL_CAMBIO
 * trae la cotizacion nueva y la pantalla la necesita entera.
 *
 * @param ip la del comprador (ipDelCliente), solo donde el backend la usa: la
 *           cotizacion, que es lo que se limita por IP.
 */
export async function reenviar(
  ruta: string,
  cuerpo: unknown,
  ip: string | null = null,
): Promise<{ status: number; json: unknown }> {
  const base = process.env.BACKEND_URL ?? "http://localhost:8080";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (ip && isIP(ip)) headers["X-Forwarded-For"] = ip;
  let respuesta: Response;
  try {
    respuesta = await alBackend(`${base}${ruta}`, {
      method: "POST",
      headers,
      body: JSON.stringify(cuerpo),
      cache: "no-store",
    });
  } catch {
    return { status: 503, json: { error: "backend_unreachable", message: "No se pudo contactar el servidor" } };
  }

  const textoRespuesta = await respuesta.text();
  try {
    return {
      status: respuesta.status,
      json: textoRespuesta.trim() === "" ? {} : JSON.parse(textoRespuesta),
    };
  } catch {
    return {
      status: respuesta.status,
      json: { error: `http_${respuesta.status}`, message: "Respuesta inesperada del servidor" },
    };
  }
}
