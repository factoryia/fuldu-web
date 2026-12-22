import {
  agregarLineaDeRecepcionAction,
  anularRecepcionAction,
  consolidadoAction,
  corregirLineaDeRecepcionAction,
  guardarFacturaDeRecepcionAction,
  insumosDeRecepcionAction,
  proveedoresDeRecepcionAction,
  quitarLineaDeRecepcionAction,
  recepcionesRecientesAction,
  recibirRecepcionAction,
  registrarRecepcionEnElPosAction,
  soporteDeRecepcionAction,
  subirFacturaDeRecepcionAction,
  verRecepcionAction,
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
  FacturaDeRecepcion,
  InsumoDeRecepcion,
  LineaParaRecepcion,
  MetodoDelSugerido,
  ProveedorDeRecepcion,
  RecepcionDeProveedor,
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

/** Lo que la sede le pide al servidor para recibir proveedor (spec recepcion-de-proveedor.md). */
export interface AccionesDeRecepcion {
  proveedores(businessId: string): Promise<Resultado<ProveedorDeRecepcion[]>>;
  insumos(businessId: string): Promise<Resultado<InsumoDeRecepcion[]>>;
  recientes(businessId: string, sede: string): Promise<Resultado<RecepcionDeProveedor[]>>;
  /** Sube la foto o el PDF; el servidor la lee y puede tardar hasta un minuto. */
  subirFactura(businessId: string, sede: string, archivo: File): Promise<Resultado<RecepcionDeProveedor>>;
  ver(businessId: string, id: string): Promise<Resultado<RecepcionDeProveedor>>;
  guardarFactura(
    businessId: string,
    id: string,
    factura: FacturaDeRecepcion,
  ): Promise<Resultado<RecepcionDeProveedor>>;
  agregarLinea(
    businessId: string,
    id: string,
    linea: LineaParaRecepcion,
  ): Promise<Resultado<RecepcionDeProveedor>>;
  corregirLinea(
    businessId: string,
    id: string,
    lineaId: string,
    linea: LineaParaRecepcion,
  ): Promise<Resultado<RecepcionDeProveedor>>;
  quitarLinea(businessId: string, id: string, lineaId: string): Promise<Resultado<RecepcionDeProveedor>>;
  recibir(businessId: string, id: string): Promise<Resultado<RecepcionDeProveedor>>;
  anular(businessId: string, id: string, razon: string): Promise<Resultado<RecepcionDeProveedor>>;
  /** REC-14: el numero de la entrada del POS con la foto del desprendible. */
  registrarEnElPos(
    businessId: string,
    id: string,
    numero: string,
    desprendible: File,
  ): Promise<Resultado<RecepcionDeProveedor>>;
  /** REC-15: un enlace temporal al PDF de soporte. */
  soporte(businessId: string, id: string): Promise<Resultado<{ url: string }>>;
}

export const ACCIONES_DE_RECEPCION: AccionesDeRecepcion = {
  // En funciones, como las del traslado: una prueba que simula las acciones de servidor no tiene que nombrar estas.
  proveedores: (businessId) => proveedoresDeRecepcionAction(businessId),
  insumos: (businessId) => insumosDeRecepcionAction(businessId),
  recientes: (businessId, sede) => recepcionesRecientesAction(businessId, sede),
  subirFactura: (businessId, sede, archivo) => {
    const formulario = new FormData();
    formulario.append("sede", sede);
    formulario.append("file", archivo);
    return subirFacturaDeRecepcionAction(businessId, formulario);
  },
  ver: (businessId, id) => verRecepcionAction(businessId, id),
  guardarFactura: (businessId, id, factura) => guardarFacturaDeRecepcionAction(businessId, id, factura),
  agregarLinea: (businessId, id, linea) => agregarLineaDeRecepcionAction(businessId, id, linea),
  corregirLinea: (businessId, id, lineaId, linea) =>
    corregirLineaDeRecepcionAction(businessId, id, lineaId, linea),
  quitarLinea: (businessId, id, lineaId) => quitarLineaDeRecepcionAction(businessId, id, lineaId),
  recibir: (businessId, id) => recibirRecepcionAction(businessId, id),
  anular: (businessId, id, razon) => anularRecepcionAction(businessId, id, razon),
  registrarEnElPos: (businessId, id, numero, desprendible) => {
    const formulario = new FormData();
    formulario.append("posNumber", numero);
    formulario.append("file", desprendible);
    return registrarRecepcionEnElPosAction(businessId, id, formulario);
  },
  soporte: (businessId, id) => soporteDeRecepcionAction(businessId, id),
};
