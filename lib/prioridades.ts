import type { CatalogPriorityBrand, CatalogProductPriority, Product } from "@/types";

/**
 * Textos y reglas de presentacion de Tienda > Prioridades.
 *
 * La prioridad efectiva NO se calcula aqui: llega del backend, que usa la misma
 * precedencia que la busqueda del agente. Aqui solo se decide como se dice.
 * Modulo plano a proposito: lo usan la pagina (servidor) y el componente (cliente).
 */

export const DESCRIPCION_PRIORIDADES =
  "Elige que marcas y productos ofrece primero el agente cuando encajan con lo que pide el cliente. No cambia precios, stock ni lo que se ve en la tienda.";

export const AVISO_SIEMPRE =
  "El agente nunca ofrece por esto un producto que no coincide con lo que pidio el cliente, ni uno agotado u oculto.";

export function avisoTiendaExterna(dominio: string) {
  return `Tu agente consulta tu tienda ${dominio}. Estas prioridades solo aplican al catalogo de mezzi, asi que hoy no cambian lo que recomienda.`;
}

export const SOLO_LECTURA = "Solo quien administra la tienda puede cambiar prioridades";
export const MARCA_SIN_PRODUCTOS = "Ningun producto tiene esta marca. Si la escribiste distinto, prioriza la nueva.";
export const MARCA_SIN_VENTA = "Ninguno a la venta: el agente no los ofrecera mientras esten agotados u ocultos";
export const EXCEPCION_SIN_EFECTO = "Su marca ya no es prioritaria: esta excepcion no hace nada";
export const NO_SE_OFRECE = "Hoy el agente no lo ofrece como disponible";

export type EstadoDeVenta = "Oculto" | "Sin precio" | "Agotado" | "A la venta";

/** El primero que aplique, en este orden. "A la venta" es lo que el agente ofrece como disponible. */
export function estadoDeVenta(p: Product): EstadoDeVenta {
  if (!p.published) return "Oculto";
  if (p.priceCents <= 0) return "Sin precio";
  if (!p.available || p.stockQuantity === 0) return "Agotado";
  return "A la venta";
}

/** Siempre en texto: el color solo acompana. */
export function etiquetaDePrioridad(prioridad: CatalogProductPriority | undefined): string {
  if (!prioridad) return "Estandar";
  if (prioridad.effective === "PRIORITARIO") {
    return prioridad.origin === "PRODUCTO" ? "Prioritario · por el producto" : "Prioritario · por su marca";
  }
  return prioridad.rule === "ESTANDAR" ? "Estandar · excepcion" : "Estandar";
}

/**
 * La marca del catalogo a la que pertenece un producto. Por su escritura exacta
 * (`spellings` trae las del catalogo tal cual): asi no se repite aqui la forma
 * en que el backend junta mayusculas, tildes y espacios.
 */
export function marcaDelProducto(p: Product, marcas: CatalogPriorityBrand[]): CatalogPriorityBrand | undefined {
  const escrita = p.brand?.trim();
  if (!escrita) return undefined;
  return marcas.find((m) => m.spellings.includes(escrita));
}

/** Las prioritarias primero; dentro de cada grupo, por nombre. */
export function ordenarMarcas(marcas: CatalogPriorityBrand[]): CatalogPriorityBrand[] {
  return [...marcas].sort(
    (a, b) =>
      Number(b.prioritized) - Number(a.prioritized) || a.label.localeCompare(b.label, "es", { sensitivity: "base" }),
  );
}

/** Para buscar: sin tildes ni mayusculas. */
export function normal(texto: string | null | undefined): string {
  return (texto ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

export function cuantos(n: number, uno: string, varios: string) {
  return `${n} ${n === 1 ? uno : varios}`;
}
