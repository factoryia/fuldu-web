import { NextResponse } from "next/server";

import { ipDelCliente, reenviar, validarLineas } from "@/lib/tienda/pedido-publico";

/**
 * El precio de un carrito de la tienda publica `/t/<slug>`, con promociones,
 * sin guardar nada (spec de promociones, F4). Devuelve el token con el que el
 * pedido cobra exactamente esto, si todo se puede pedir.
 *
 * Solo viajan ids y cantidades: el precio lo pone el servidor. Y la IP del
 * comprador que puso Caddy, para que el limite de cotizaciones del backend
 * cuente por cliente y no por este servidor (ver ipDelCliente).
 */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Carrito ilegible" }, { status: 400 });
  }

  const items = validarLineas((cuerpo as Record<string, unknown> | null)?.items);
  if (typeof items === "string") {
    return NextResponse.json({ error: "bad_request", message: items }, { status: 400 });
  }

  const { status, json } = await reenviar(
    `/api/tiendas/${encodeURIComponent(slug)}/pedidos/cotizacion`,
    { items },
    ipDelCliente(request),
  );
  return NextResponse.json(json, { status, headers: { "Cache-Control": "no-store" } });
}
