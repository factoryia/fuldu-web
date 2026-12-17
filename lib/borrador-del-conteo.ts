import {
  conConteo,
  seCuentaAMano,
  yaContado,
  type Ediciones,
} from "@/lib/pedido-de-abastecimiento";
import type { PedidoSugerido } from "@/types";

/**
 * El borrador del conteo de la sede (25 nov 2026). Contar los insumos manuales
 * es lo que mas tarda y se hace de pie, con el celular: si la pantalla se
 * recarga o se cierra, lo contado no se puede perder. Se guarda solo en este
 * equipo, por negocio, sede y dia de pedido, y dura un dia: un conteo de ayer
 * ya no dice lo que hay.
 */
const DURA_MS = 24 * 60 * 60 * 1000;

export function claveDelBorrador(businessId: string, pedido: PedidoSugerido): string {
  return `mezzi:abastecimiento:conteo:${businessId}:${pedido.idalmacen}:${pedido.fechaPedido}`;
}

/** Lo contado que se guardo en este equipo, por referencia del insumo. */
export function leerBorrador(clave: string, ahora = Date.now()): Record<string, string> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(clave) ?? "null");
    if (!v || typeof v !== "object") return {};
    const { guardado, contados } = v as { guardado?: unknown; contados?: unknown };
    if (typeof guardado !== "number" || ahora - guardado > DURA_MS) return {};
    if (!contados || typeof contados !== "object") return {};
    const limpio: Record<string, string> = {};
    for (const [ref, c] of Object.entries(contados))
      if (typeof c === "string" && yaContado({ cantidad: "", justificacion: "", contado: c }))
        limpio[ref] = c;
    return limpio;
  } catch {
    return {};
  }
}

export function guardarBorrador(clave: string, ediciones: Ediciones, ahora = Date.now()) {
  const contados: Record<string, string> = {};
  for (const [ref, e] of Object.entries(ediciones))
    if (yaContado(e)) contados[ref] = e.contado ?? "";
  try {
    if (Object.keys(contados).length === 0) localStorage.removeItem(clave);
    else localStorage.setItem(clave, JSON.stringify({ guardado: ahora, contados }));
  } catch {
    // Sin almacenamiento (modo privado): el conteo dura lo que dure la pantalla.
  }
}

export function borrarBorrador(clave: string) {
  try {
    localStorage.removeItem(clave);
  } catch {
    // Nada que borrar.
  }
}

/**
 * Las ediciones con lo contado que se recupera. Solo entra en los insumos que
 * se cuentan a mano y aun no tienen conteo, y lo que se pide sigue a lo
 * sugerido con ese conteo, igual que al contarlo en la pantalla.
 */
export function conBorrador(
  pedido: PedidoSugerido,
  ediciones: Ediciones,
  contados: Record<string, string>,
): { ediciones: Ediciones; recuperados: number } {
  const siguientes = { ...ediciones };
  let recuperados = 0;
  for (const i of pedido.insumos) {
    const contado = contados[i.productRef];
    const antes = ediciones[i.productRef] ?? { cantidad: "", justificacion: "" };
    if (contado === undefined || !seCuentaAMano(i) || yaContado(antes)) continue;
    const despues = { ...antes, contado };
    const sugerido = conConteo(i, despues).sugerido;
    despues.cantidad = sugerido > 0 ? String(sugerido).replace(".", ",") : "";
    siguientes[i.productRef] = despues;
    recuperados++;
  }
  return { ediciones: siguientes, recuperados };
}
