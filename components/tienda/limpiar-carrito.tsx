"use client";

import { useEffect } from "react";

import { guardarCarrito } from "@/lib/tienda/carrito";

/**
 * Vacia el carrito guardado cuando el pedido ya se pago.
 *
 * El carrito vive en localStorage y la pagina de gracias es de servidor: este
 * es el unico sitio que puede tocarlo. Solo con el pago confirmado: si el
 * cliente volvio sin pagar, sus productos siguen ahi para reintentar.
 */
export function LimpiarCarrito({ slug, pagado }: { slug: string; pagado: boolean }) {
  useEffect(() => {
    if (pagado) guardarCarrito(slug, []);
  }, [slug, pagado]);
  return null;
}
