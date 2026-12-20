import type { ResultadoDelGuardado } from "@/lib/actions/productos";
import { formatCop } from "@/lib/format";
import { centavos } from "@/lib/precio-del-formulario";
import type { AccionDePromocion, EstadoDePromocion, Product, ProductPromotion, PromotionInput } from "@/types";

/**
 * Cuando el panel tiene que preguntar que pasa con la promocion de un
 * producto al cambiarle el precio (spec de promociones, F5).
 *
 * Aqui no se calcula ningun precio: el resultado de cada decision lo calcula
 * el servidor (simularProductoAction). Esto solo decide si hay algo que
 * preguntar.
 */

/**
 * La promocion de ESTE producto que un precio nuevo puede cambiar: activa y
 * sin vencer (vigente, programada, suspendida o ya sin precio valido). Una
 * inactiva no se aplica, y al activarla el backend vuelve a validar el
 * precio; una vencida no vuelve. Las del resto del grupo de variantes no
 * cuentan: cada variante tiene la suya.
 */
export function promocionAfectable(producto: Product | null): ProductPromotion | null {
  const p = producto?.promotion;
  if (!p || !p.active || p.status === "VENCIDA") return null;
  return p;
}

/**
 * Si al guardar este formulario hay que decidir sobre la promocion: el precio
 * de lista cambia (leido como se va a guardar) y hay una promocion afectable.
 * Un precio que no se puede leer no pregunta: el guardado lo rechaza con su
 * mensaje de campo.
 */
export function pideDecision(producto: Product | null, datos: FormData): boolean {
  if (!producto || !promocionAfectable(producto)) return false;
  // Ya se decidio en la seccion Promocion del formulario (F8): no se vuelve a preguntar.
  const accion = String(datos.get("promotionAction") ?? "");
  if (accion === "SET" || accion === "REMOVE") return false;
  const nuevo = centavos(String(datos.get("priceCents") ?? ""));
  if (nuevo === "invalido") return false;
  return (nuevo ?? 0) !== producto.priceCents;
}

/**
 * El formulario del producto con la decision sobre su promocion. Sin
 * archivos, para simular: no se suben.
 */
export function conDecision(
  datos: FormData,
  decision: AccionDePromocion,
  promocion: PromotionInput | null,
  { conArchivos }: { conArchivos: boolean },
): FormData {
  const fd = new FormData();
  for (const [k, v] of datos.entries()) {
    if (k === "promotionAction" || k === "promotion") continue;
    if (!conArchivos && v instanceof File) continue;
    fd.append(k, v);
  }
  fd.set("promotionAction", decision);
  if (promocion) fd.set("promotion", JSON.stringify(promocion));
  return fd;
}

export const ESTADO_DE_PROMOCION: Record<EstadoDePromocion, string> = {
  VIGENTE: "vigente",
  PROGRAMADA: "programada",
  SUSPENDIDA: "suspendida",
  INVALIDA: "sin un precio valido",
  INACTIVA: "inactiva",
  VENCIDA: "vencida",
};

/** Por que no se aplica una promocion SUSPENDIDA (EstadoDePromocion.Suspension). */
export const MOTIVO_DE_SUSPENSION: Record<string, string> = {
  SIN_MODULO_TIENDA: "El negocio no tiene el modulo Tienda encendido.",
  TIENDA_EXTERNA: "Hay una tienda externa conectada: el agente le pregunta a ella y no veria la promocion.",
  SITIO_CON_IA:
    "Hay un sitio con IA publicado o de prueba de antes de las promociones, que mostraria el precio sin la promocion. Publicalo de nuevo para que cotice con fuldu.",
  SIN_CONFIRMACION: "El texto o las reglas cambiaron despues de aceptarlas: hay que aceptarlas de nuevo.",
  OFERTA_FIJA: "El producto tiene precio de oferta, y no se acumulan: manda la oferta.",
};

/** Por que una promocion no deja un precio valido (EstadoDePromocion.Invalidez). */
export const MOTIVO_DE_INVALIDEZ: Record<string, string> = {
  SIN_PRECIO_DE_LISTA: "El producto no tiene precio que rebajar.",
  PRECIO_FINAL_NO_POSITIVO: "El descuento deja el precio en cero o por debajo.",
  NO_REBAJA: "Con el redondeo, el precio queda igual al de lista: no rebaja nada.",
};

/** Lo que quedo guardado, en una frase, con los precios que devolvio el servidor. */
export function resumenDelGuardado(r: ResultadoDelGuardado | undefined): string {
  if (!r) return "Producto guardado.";
  const paga =
    r.effectivePriceCents == null ? "" : `; un cliente paga ${formatCop(r.effectivePriceCents)} por unidad`;
  const promo = r.promotion
    ? ` (promocion ${r.promotion.name}: ${ESTADO_DE_PROMOCION[r.promotion.status]})`
    : " (sin promocion)";
  return `Guardado. Precio de lista ${formatCop(r.priceCents)}${paga}${promo}.`;
}
