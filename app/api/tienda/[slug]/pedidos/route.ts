import { NextResponse } from "next/server";

import { reenviar, validarPedido } from "@/lib/tienda/pedido-publico";

/**
 * Crea un pedido desde la tienda publica `/t/<slug>`.
 *
 * No hay sesion: compra un cliente, no el negocio. El handler existe para que
 * el navegador hable con este dominio y no con el backend directo (CORS,
 * BACKEND_URL interna). Lo que llega se revisa por forma —items con id y
 * cantidad, nombre, telefono, metodo, y la cotizacion con su llave si viene— y
 * se reenvia: el precio y el total los decide el servidor con los productos de
 * mezzi, nunca la pagina. Con quoteToken cobra exactamente lo cotizado o
 * responde 409 TOTAL_CAMBIO con la cotizacion nueva.
 */
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request", message: "Pedido ilegible" }, { status: 400 });
  }

  const pedido = validarPedido(cuerpo);
  if (typeof pedido === "string") {
    return NextResponse.json({ error: "bad_request", message: pedido }, { status: 400 });
  }

  // El origen lo pone este servidor, no la pagina: lo que pasa por aqui es un
  // pedido de la tienda de mezzi. Sirve para atribuir ventas, no para cobrar.
  const { status, json } = await reenviar(`/api/tiendas/${encodeURIComponent(slug)}/pedidos`, {
    ...pedido,
    origen: "TIENDA",
  });
  return NextResponse.json(json, { status, headers: { "Cache-Control": "no-store" } });
}
