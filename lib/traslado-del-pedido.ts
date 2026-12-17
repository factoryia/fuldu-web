import type { EstadoDelPedido, PasoDelTraslado, PedidoDeAbastecimiento } from "@/types";

/**
 * El camino del traslado de un pedido (tarea 7 de Al Carbon, 13 nov 2026):
 * aprobado, traslado guardado en el POS (con su numero), alistado, enviado a
 * la sede y recibido. Registrar lo que sale lo deja alistado; pasa a enviado
 * al cerrar el traslado con la tirilla firmada y la planilla de calidad
 * (reunion del 11 de noviembre de 2026). Las mismas reglas del servidor, para la pantalla y la
 * demostracion; el servidor las vuelve a revisar.
 */

/** Como se dice cada estado en pantalla y en la bitacora. */
export const NOMBRE_DEL_ESTADO: Record<EstadoDelPedido, string> = {
  ENVIADO: "Enviado por la sede",
  APROBADO: "Aprobado",
  DEVUELTO: "Devuelto",
  TRASLADO_GUARDADO: "Traslado guardado",
  ALISTADO: "Alistado",
  DESPACHADO: "Enviado a la sede",
  RECIBIDO: "Recibido",
};

/** El camino en orden, para mostrar en que paso va. */
export const CAMINO: EstadoDelPedido[] = [
  "APROBADO",
  "TRASLADO_GUARDADO",
  "ALISTADO",
  "DESPACHADO",
  "RECIBIDO",
];

/** Si todavia no ha salido para la sede: aprobado, con el traslado guardado o alistado. */
export function porDespachar(e: EstadoDelPedido): boolean {
  return e === "APROBADO" || e === "TRASLADO_GUARDADO" || e === "ALISTADO";
}

/** Si a la bodega le falta registrar lo que sale de cada insumo. */
export function porAlistar(p: { status: EstadoDelPedido; dispatchedAt?: string | null }): boolean {
  return porDespachar(p.status) && !p.dispatchedAt;
}

/** Si la bodega ya registro lo que sale (alistado), haya salido o no para la sede. */
export function conLoQueSale(p: { status: EstadoDelPedido; dispatchedAt?: string | null }): boolean {
  return !!p.dispatchedAt || yaSalio(p.status);
}

/** Si ya salio para la sede: enviado, o recibido. */
export function yaSalio(e: EstadoDelPedido): boolean {
  return e === "DESPACHADO" || e === "RECIBIDO";
}

/** Si se puede guardar (o corregir) el numero del traslado: hasta que sale para la sede. */
export function admiteNumero(e: EstadoDelPedido): boolean {
  return porDespachar(e);
}

/**
 * El numero como lo da el POS: solo digitos ("24.638" queda "24638"); null si
 * lleva letras o esta vacio.
 */
export function numeroDeTraslado(texto: string | undefined | null): string | null {
  const limpio = (texto ?? "").trim().replace(/[.\s]/g, "");
  return /^\d{1,20}$/.test(limpio) ? limpio : null;
}

/** Lo que se deja escribir en el numero del traslado: digitos y el punto de miles. */
export function soloNumeroDeTraslado(texto: string): string {
  return texto.replace(/[^\d.]/g, "");
}

/**
 * A que estado pasa el pedido con ese paso. Guardar el traslado con el pedido
 * ya guardado o alistado solo corrige el numero y no lo devuelve de estado.
 */
export function siguientePaso(
  p: Pick<PedidoDeAbastecimiento, "status">,
  paso: PasoDelTraslado,
  numero?: string,
):
  | { ok: true; estado: EstadoDelPedido; numero: string | null }
  | { ok: false; message: string } {
  const actual = p.status;
  if (paso === "TRASLADO_GUARDADO") {
    if (!admiteNumero(actual))
      return { ok: false, message: "Para guardar el traslado el pedido tiene que estar aprobado." };
    const n = numeroDeTraslado(numero);
    if (!n) return { ok: false, message: "El número del traslado lleva solo números (por ejemplo 24638)." };
    return { ok: true, estado: actual === "APROBADO" ? "TRASLADO_GUARDADO" : actual, numero: n };
  }
  if (paso === "ALISTADO") {
    if (actual !== "TRASLADO_GUARDADO")
      return { ok: false, message: "Para marcarlo alistado el pedido tiene que tener el traslado guardado." };
    return { ok: true, estado: "ALISTADO", numero: null };
  }
  if (actual !== "DESPACHADO")
    return { ok: false, message: "Para marcarlo recibido el pedido tiene que estar enviado a la sede." };
  return { ok: true, estado: "RECIBIDO", numero: null };
}
