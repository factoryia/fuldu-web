"use client";

import { useSyncExternalStore } from "react";

import { RUTA_DE_PRODUCTOS } from "@/lib/admin/vista-de-productos";

// Por negocio: una coleccion o una marca de otro negocio aqui no existe.
const clave = (businessId: string) => `productos:vista:${businessId}`;

/** La lista anota donde quedo, para que la ficha y el formulario sepan a donde volver. */
export function recordarRutaDeProductos(businessId: string, ruta: string) {
  try {
    window.sessionStorage.setItem(clave(businessId), ruta);
  } catch {
    // Sin almacenamiento se vuelve a la primera pagina, como antes.
  }
}

function leer(businessId: string): string {
  try {
    const ruta = window.sessionStorage.getItem(clave(businessId));
    return ruta?.startsWith(`${RUTA_DE_PRODUCTOS}?`) ? ruta : RUTA_DE_PRODUCTOS;
  } catch {
    return RUTA_DE_PRODUCTOS;
  }
}

const sinAvisos = () => () => {};

/** A donde se vuelve desde un producto: la lista tal como se dejo en esta pestana. */
export function useRutaDeProductos(businessId: string): string {
  return useSyncExternalStore(
    sinAvisos,
    () => leer(businessId),
    () => RUTA_DE_PRODUCTOS,
  );
}
