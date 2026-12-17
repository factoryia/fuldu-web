/**
 * Asignacion de inventario y despacho de un pedido (motor de despacho, Fase 2, V318). Solo lo ve el equipo: el
 * cliente y los agentes nunca saben de que sede sale su pedido.
 */

export type ModalidadDePago = "ANTICIPADO" | "CONTRA_ENTREGA";

export type EstadoDeAsignacion =
  | "PENDIENTE"
  | "RECOMENDADA"
  | "MODIFICADA"
  | "CONFIRMADA"
  | "EN_PREPARACION"
  | "DESPACHADA"
  | "ENTREGADA"
  | "CANCELADA";

export type AccionDeDespacho =
  | "RECALCULAR"
  | "ACEPTAR"
  | "MODIFICAR"
  | "CONFIRMAR"
  | "INICIAR_PREPARACION"
  | "DESPACHAR"
  | "REGISTRAR_DEVOLUCION"
  | "CAMBIAR_MODALIDAD"
  | "REINTENTAR_LUCIA"
  | "RESOLVER_LUCIA"
  | "REGISTRAR_ENTREGA";

export type ExistenciaEnUbicacion = { ubicacion: string; nombre: string; cantidad: number; elegible: boolean };

export type TomaDeUbicacion = { ubicacion: string; nombre: string; cantidad: number };

export type ProductoDelDespacho = {
  producto: string;
  titulo: string;
  sku: string | null;
  solicitado: number;
  asignado: number;
  pendiente: number;
  motivo: string | null;
  kit: boolean;
  tomas: TomaDeUbicacion[];
  existencias: ExistenciaEnUbicacion[];
};

export type EstadoEnLucia =
  | "SIN_LUCIA"
  | "NO_APLICA_TODAVIA"
  | "PENDIENTE"
  | "REGISTRADO"
  | "ERROR"
  | "INCIERTO"
  | "BLOQUEADO";

export type DespachoEnLucia = {
  conectado: boolean;
  estado: EstadoEnLucia;
  momento: string | null;
  sucursal: number | null;
  bloqueo: string | null;
  consecutivo: string | null;
  error: string | null;
  anulacionPendiente: boolean;
  /** Antes de preparar: con esta asignacion no se podra registrar sola en Lucia. */
  aviso: string | null;
  /** El registro se confirmo o se hizo a mano en Lucia. */
  manual: boolean;
};

export type DespachoDelPedido = {
  orderId: string;
  operando: boolean;
  modalidad: ModalidadDePago;
  estado: EstadoDeAsignacion;
  version: number;
  destino: string | null;
  regla: string | null;
  politica: string | null;
  cobertura: string | null;
  explicacion: string | null;
  generadaEn: string | null;
  confirmadaEn: string | null;
  preparacionEn: string | null;
  despachadaEn: string | null;
  conFaltantes: boolean;
  incidencia: string | null;
  devolucionPendiente: boolean;
  variasUbicaciones: boolean;
  dividirUnidades: boolean;
  productos: ProductoDelDespacho[];
  porUbicacion: { ubicacion: string; nombre: string; unidades: number }[];
  ubicaciones: ExistenciaEnUbicacion[];
  lucia: DespachoEnLucia;
  financiero: "PENDIENTE_DE_PAGO" | "PAGADO" | "CANCELADO";
  unidadesAseguradas: boolean;
  sugerenciaDeModalidad: string | null;
  acciones: AccionDeDespacho[];
};

/** Lo que manda el panel al cambiar la asignacion: las unidades por ubicacion de cada producto. */
export type DecisionDeDespacho = {
  version: number;
  confirm: boolean;
  lines: { productId: string; takes: { locationId: string; quantity: number }[] }[];
};

export type VinculoConLucia = {
  ubicacion: string;
  nombre: string;
  activa: boolean;
  enLinea: boolean;
  sucursal: number | null;
  estado: "VINCULADA" | "SIN_VINCULO" | "INCONSISTENTE";
  detalle: string | null;
};

export type VinculosConLucia = { conectado: boolean; empresa: string | null; ubicaciones: VinculoConLucia[] };

export const ESTADO_DE_ASIGNACION: Record<EstadoDeAsignacion, string> = {
  PENDIENTE: "Sin recomendacion",
  RECOMENDADA: "Recomendada",
  MODIFICADA: "Modificada sin confirmar",
  CONFIRMADA: "Confirmada",
  EN_PREPARACION: "En preparacion",
  DESPACHADA: "Despachada",
  ENTREGADA: "Entregada",
  CANCELADA: "Cancelada",
};

export const ESTADO_EN_LUCIA: Record<EstadoEnLucia, string> = {
  SIN_LUCIA: "Sin Lucia",
  NO_APLICA_TODAVIA: "Todavia no",
  PENDIENTE: "Pendiente",
  REGISTRADO: "Registrado",
  ERROR: "Con error",
  INCIERTO: "Por conciliar",
  BLOQUEADO: "Requiere definicion",
};

export const FINANCIERO: Record<DespachoDelPedido["financiero"], string> = {
  PENDIENTE_DE_PAGO: "Pendiente de pago",
  PAGADO: "Pagado",
  CANCELADO: "Cancelado",
};

export const MOTIVO_PENDIENTE: Record<string, string> = {
  SIN_EXISTENCIAS: "Sin existencias",
  EXISTENCIAS_INSUFICIENTES: "Existencias insuficientes",
  RESTRICCION_LOGISTICA: "La configuracion no deja combinar ubicaciones",
  POR_VERIFICAR: "Existencias por verificar",
  ASIGNACION_MANUAL: "Sin asignar",
  SIN_CONTROL_DE_STOCK: "Sin control de inventario: no sale de ninguna ubicacion",
};

/** Las tomas que se editan en pantalla: por producto, cantidad por ubicacion. */
export type Borrador = Record<string, Record<string, number>>;

export function borradorDe(d: DespachoDelPedido): Borrador {
  const b: Borrador = {};
  for (const p of d.productos) {
    b[p.producto] = {};
    for (const t of p.tomas) b[p.producto][t.ubicacion] = t.cantidad;
  }
  return b;
}

/** Lo que el borrador asigna de un producto. */
export function asignadoEn(b: Borrador, producto: string): number {
  return Object.values(b[producto] ?? {}).reduce((s, n) => s + (Number.isFinite(n) && n > 0 ? n : 0), 0);
}

/**
 * Revisa el borrador como lo hara el backend, para avisar antes de mandar. El backend vuelve a revisar todo y bajo
 * bloqueo: esto solo evita viajes inutiles.
 */
export function problemasDelBorrador(d: DespachoDelPedido, b: Borrador): string[] {
  const r: string[] = [];
  const usadas = new Set<string>();
  for (const p of d.productos) {
    const tomas = Object.entries(b[p.producto] ?? {}).filter(([, n]) => n > 0);
    const total = tomas.reduce((s, [, n]) => s + n, 0);
    if (total > p.solicitado) r.push(`${p.titulo}: asignas ${total} y el pedido lleva ${p.solicitado}.`);
    if (!d.dividirUnidades && tomas.length > 1) {
      r.push(`${p.titulo}: la configuracion no deja repartir sus unidades entre ubicaciones.`);
    }
    for (const [u, n] of tomas) {
      usadas.add(u);
      const e = p.existencias.find((x) => x.ubicacion === u);
      if (!e || !e.elegible) r.push(`${p.titulo}: una de las ubicaciones no despacha pedidos.`);
      else if (!d.unidadesAseguradas && n > e.cantidad) r.push(`${p.titulo}: en ${e.nombre} solo hay ${e.cantidad}.`);
    }
  }
  if (!d.variasUbicaciones && usadas.size > 1) r.push("Este negocio despacha cada pedido desde una sola ubicacion.");
  return r;
}

export function decisionDe(d: DespachoDelPedido, b: Borrador, confirmar: boolean): DecisionDeDespacho {
  return {
    version: d.version,
    confirm: confirmar,
    lines: d.productos.map((p) => ({
      productId: p.producto,
      takes: Object.entries(b[p.producto] ?? {})
        .filter(([, n]) => n > 0)
        .map(([locationId, quantity]) => ({ locationId, quantity })),
    })),
  };
}
