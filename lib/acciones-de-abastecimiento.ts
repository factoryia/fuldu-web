import {
  consolidadoAction,
  decidirPedidoAction,
  despacharPedidoAction,
  enviarPedidoAction,
  enviarTrasladoAction,
  pasoDelTrasladoAction,
  pedidoSugeridoAction,
  registrarNumeroDelTrasladoAction,
  stockDeBodegaAction,
  subirDocumentoDelTrasladoAction,
  verPedidoAction,
  verTrasladoAction,
} from "@/lib/actions/abastecimiento";
import type { AjusteDeLinea, PedidoParaEnviar } from "@/lib/api";
import type {
  ConsolidadoDelPedido,
  DocumentoDelTraslado,
  MetodoDelSugerido,
  PasoDelTraslado,
  PedidoDeAbastecimiento,
  PedidoSugerido,
  TrasladoDelPedido,
} from "@/types";

export type Resultado<T> =
  { ok: true; datos: T } | { ok: false; message: string };

/** Lo que Abastecimiento le pide al servidor; la demostracion lo cambia por datos de ejemplo. */
export interface AccionesDeSede {
  pedidoSugerido(
    businessId: string,
    sede: string,
    fecha?: string,
    metodo?: MetodoDelSugerido,
  ): Promise<Resultado<PedidoSugerido>>;
  enviarPedido(
    businessId: string,
    pedido: PedidoParaEnviar,
  ): Promise<Resultado<PedidoDeAbastecimiento>>;
}

/** Lo que Control le pide al servidor. */
export interface AccionesDeControl {
  verPedido(
    businessId: string,
    pedidoId: string,
  ): Promise<Resultado<PedidoDeAbastecimiento>>;
  /** Aprobar (con la cantidad que compras acepta de cada insumo) o devolver. */
  decidirPedido(
    businessId: string,
    pedidoId: string,
    aprobar: boolean,
    nota?: string,
    ajustes?: AjusteDeLinea[],
  ): Promise<Resultado<PedidoDeAbastecimiento>>;
  /** La bodega registra lo que despacho de cada insumo. */
  despacharPedido(
    businessId: string,
    pedidoId: string,
    despachado: { productRef: string; dispatched: number }[],
    nota?: string,
  ): Promise<Resultado<PedidoDeAbastecimiento>>;
  /** Un paso del traslado (tarea 7): guardado con su numero, alistado o recibido. */
  pasoDelTraslado(
    businessId: string,
    pedidoId: string,
    paso: PasoDelTraslado,
    numero?: string,
    nota?: string,
  ): Promise<Resultado<PedidoDeAbastecimiento>>;
  consolidado(
    businessId: string,
    fecha: string,
  ): Promise<Resultado<ConsolidadoDelPedido>>;
  stockDeBodega(businessId: string): Promise<Record<string, number>>;
}

/** Lo que la bodega le pide al servidor sobre el traslado al POS de cada pedido. */
export interface AccionesDeTraslado {
  verTraslado(
    businessId: string,
    pedidoId: string,
  ): Promise<Resultado<TrasladoDelPedido>>;
  registrarNumero(
    businessId: string,
    pedidoId: string,
    numero: string,
  ): Promise<Resultado<TrasladoDelPedido>>;
  subirDocumento(
    businessId: string,
    pedidoId: string,
    tipo: DocumentoDelTraslado,
    archivo: File,
  ): Promise<Resultado<TrasladoDelPedido>>;
  enviarTraslado(
    businessId: string,
    pedidoId: string,
  ): Promise<Resultado<TrasladoDelPedido>>;
}

export const ACCIONES_DE_SEDE: AccionesDeSede = {
  pedidoSugerido: pedidoSugeridoAction,
  enviarPedido: enviarPedidoAction,
};

export const ACCIONES_DE_CONTROL: AccionesDeControl = {
  verPedido: verPedidoAction,
  decidirPedido: decidirPedidoAction,
  despacharPedido: despacharPedidoAction,
  pasoDelTraslado: pasoDelTrasladoAction,
  consolidado: consolidadoAction,
  stockDeBodega: stockDeBodegaAction,
};

export const ACCIONES_DE_TRASLADO: AccionesDeTraslado = {
  // En funciones: asi quien simula las acciones de servidor en una prueba no tiene que nombrar estas.
  verTraslado: (businessId, pedidoId) => verTrasladoAction(businessId, pedidoId),
  registrarNumero: (businessId, pedidoId, numero) =>
    registrarNumeroDelTrasladoAction(businessId, pedidoId, numero),
  subirDocumento: (businessId, pedidoId, tipo, archivo) => {
    const formulario = new FormData();
    formulario.append("file", archivo);
    return subirDocumentoDelTrasladoAction(businessId, pedidoId, tipo, formulario);
  },
  enviarTraslado: (businessId, pedidoId) => enviarTrasladoAction(businessId, pedidoId),
};
