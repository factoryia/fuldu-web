"use server";

import { revalidatePath } from "next/cache";

import {
  asignarSedeDeUsuario,
  BackendError,
  consultarAbastecimiento,
  decidirPedidoDeAbastecimiento,
  despacharPedidoDeAbastecimiento,
  enviarTrasladoDelPedido,
  getTrasladoDelPedido,
  registrarNumeroDelTraslado,
  subirDocumentoDelTraslado,
  pasoDelTrasladoDeAbastecimiento,
  enviarPedidoDeAbastecimiento,
  guardarAjustesDeAbastecimiento,
  getConsolidadoDeAbastecimiento,
  guardarCategoriaDeSede,
  guardarInsumoDelMaestro,
  getLimitesDeStock,
  getPedidoDeAbastecimiento,
  getPedidoSugerido,
  saveLimitesDeStock,
  agregarLineaDeRecepcion,
  anularRecepcionDeProveedor,
  corregirLineaDeRecepcion,
  getInsumosDeRecepcion,
  getProveedoresDeRecepcion,
  getSedesDeRecepcion,
  guardarProveedorDeRecepcion,
  habilitarSedeDeRecepcion,
  getRecepcionDeProveedor,
  getRecepcionesRecientes,
  guardarFacturaDeRecepcion,
  quitarLineaDeRecepcion,
  recibirRecepcionDeProveedor,
  subirFacturaDeRecepcion,
  registrarRecepcionEnElPos,
  getSoporteDeRecepcion,
  type AjusteDeLinea,
  type PedidoParaEnviar,
} from "@/lib/api";
import type {
  AjustesDeAbastecimiento,
  ConsolidadoDelPedido,
  DocumentoDelTraslado,
  InventarioDeLaSemana,
  LimiteDeStock,
  MetodoDelSugerido,
  PedidoDeAbastecimiento,
  PasoDelTraslado,
  PedidoSugerido,
  SedePos,
  TrasladoDelPedido,
  FacturaDeRecepcion,
  InsumoDeRecepcion,
  LineaParaRecepcion,
  ProveedorDeRecepcion,
  ProveedorParaGuardar,
  SedeDeRecepcion,
  RecepcionDeProveedor,
} from "@/types";

type Resultado<T> = { ok: true; datos: T } | { ok: false; message: string };

function motivo(e: unknown): string {
  return e instanceof BackendError
    ? e.message
    : "No se pudo consultar el POS. Intenta de nuevo.";
}

/** Lo que le toca pedir a la sede: lo vendido segun el POS y minimos y maximos de mezzi. */
export async function pedidoSugeridoAction(
  businessId: string,
  sede: string,
  fecha?: string,
  metodo?: MetodoDelSugerido,
): Promise<Resultado<PedidoSugerido>> {
  try {
    return {
      ok: true,
      datos: await getPedidoSugerido(
        businessId,
        sede,
        fecha || undefined,
        metodo,
      ),
    };
  } catch (e) {
    return { ok: false, message: motivo(e) };
  }
}

/** La sede envia su pedido a la bodega. */
export async function enviarPedidoAction(
  businessId: string,
  pedido: PedidoParaEnviar,
): Promise<Resultado<PedidoDeAbastecimiento>> {
  try {
    const datos = await enviarPedidoDeAbastecimiento(businessId, pedido);
    revalidatePath("/control");
    revalidatePath("/bodega");
    return { ok: true, datos };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudo enviar el pedido. Intenta de nuevo.",
    };
  }
}

export async function verPedidoAction(
  businessId: string,
  pedidoId: string,
): Promise<Resultado<PedidoDeAbastecimiento>> {
  try {
    return {
      ok: true,
      datos: await getPedidoDeAbastecimiento(businessId, pedidoId),
    };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError ? e.message : "No se pudo abrir el pedido.",
    };
  }
}

/** Compras aprueba (ajustando cantidades) o devuelve un pedido enviado. */
export async function decidirPedidoAction(
  businessId: string,
  pedidoId: string,
  aprobar: boolean,
  nota?: string,
  ajustes?: AjusteDeLinea[],
): Promise<Resultado<PedidoDeAbastecimiento>> {
  try {
    const datos = await decidirPedidoDeAbastecimiento(
      businessId,
      pedidoId,
      aprobar,
      nota,
      ajustes,
    );
    revalidatePath("/control");
    revalidatePath("/bodega");
    return { ok: true, datos };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudo guardar la decisión.",
    };
  }
}

/** La bodega registra lo que despacho de un pedido aprobado. */
export async function despacharPedidoAction(
  businessId: string,
  pedidoId: string,
  despachado: { productRef: string; dispatched: number }[],
  nota?: string,
): Promise<Resultado<PedidoDeAbastecimiento>> {
  try {
    const datos = await despacharPedidoDeAbastecimiento(
      businessId,
      pedidoId,
      despachado,
      nota,
    );
    revalidatePath("/control");
    revalidatePath("/bodega");
    return { ok: true, datos };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudo registrar el despacho.",
    };
  }
}

/** El traslado al POS de un pedido: como va, su numero y sus documentos. */
export async function verTrasladoAction(
  businessId: string,
  pedidoId: string,
): Promise<Resultado<TrasladoDelPedido>> {
  try {
    return { ok: true, datos: await getTrasladoDelPedido(businessId, pedidoId) };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError ? e.message : "No se pudo leer el traslado.",
    };
  }
}

/** La bodega registra el numero que el POS le dio al traslado. */
export async function registrarNumeroDelTrasladoAction(
  businessId: string,
  pedidoId: string,
  numero: string,
): Promise<Resultado<TrasladoDelPedido>> {
  try {
    const datos = await registrarNumeroDelTraslado(businessId, pedidoId, numero);
    revalidatePath("/bodega");
    return { ok: true, datos };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError ? e.message : "No se pudo guardar el número.",
    };
  }
}

/** La tirilla firmada o la planilla de calidad; el archivo viaja en el formulario como "file". */
export async function subirDocumentoDelTrasladoAction(
  businessId: string,
  pedidoId: string,
  tipo: DocumentoDelTraslado,
  formulario: FormData,
): Promise<Resultado<TrasladoDelPedido>> {
  const archivo = formulario.get("file");
  if (!(archivo instanceof File) || archivo.size === 0)
    return { ok: false, message: "Elige una foto o un PDF." };
  try {
    const datos = await subirDocumentoDelTraslado(businessId, pedidoId, tipo, archivo);
    revalidatePath("/bodega");
    return { ok: true, datos };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError ? e.message : "No se pudo subir el archivo.",
    };
  }
}

/** Da el traslado por enviado: pide el numero del POS y los dos documentos. */
export async function enviarTrasladoAction(
  businessId: string,
  pedidoId: string,
): Promise<Resultado<TrasladoDelPedido>> {
  try {
    const datos = await enviarTrasladoDelPedido(businessId, pedidoId);
    revalidatePath("/bodega");
    revalidatePath("/control");
    return { ok: true, datos };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError ? e.message : "No se pudo enviar el traslado.",
    };
  }
}

/** Un paso del traslado (tarea 7): guardado con su numero, alistado o recibido. */
export async function pasoDelTrasladoAction(
  businessId: string,
  pedidoId: string,
  paso: PasoDelTraslado,
  numero?: string,
  nota?: string,
): Promise<Resultado<PedidoDeAbastecimiento>> {
  try {
    const datos = await pasoDelTrasladoDeAbastecimiento(businessId, pedidoId, paso, numero, nota);
    revalidatePath("/control");
    return { ok: true, datos };
  } catch (e) {
    return {
      ok: false,
      message: e instanceof BackendError ? e.message : "No se pudo guardar el paso del traslado.",
    };
  }
}

/** Asigna (o quita, con sede null) la sede de la que responde un usuario. */
export async function asignarSedeAction(
  businessId: string,
  userId: string,
  sede: string | null,
  sedeName: string | null,
): Promise<Resultado<null>> {
  try {
    await asignarSedeDeUsuario(businessId, userId, sede, sedeName);
    revalidatePath("/stock");
    return { ok: true, datos: null };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError ? e.message : "No se pudo guardar la sede.",
    };
  }
}

/** Desde que % por encima de lo sugerido la sede justifica su pedido. */
export async function guardarUmbralAction(
  businessId: string,
  pct: number,
): Promise<Resultado<AjustesDeAbastecimiento>> {
  try {
    const datos = await guardarAjustesDeAbastecimiento(businessId, pct);
    revalidatePath("/stock");
    revalidatePath("/abastecimiento");
    return { ok: true, datos };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudo guardar el porcentaje.",
    };
  }
}

export async function consolidadoAction(
  businessId: string,
  fecha: string,
): Promise<Resultado<ConsolidadoDelPedido>> {
  try {
    return {
      ok: true,
      datos: await getConsolidadoDeAbastecimiento(businessId, fecha),
    };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudo armar el consolidado.",
    };
  }
}

/**
 * Lo que hay en la bodega (la sede PLANTA del POS), por insumo: para ver si lo
 * que piden las sedes alcanza. Sin bodega o sin POS devuelve vacio, y la
 * pantalla no pinta esa columna.
 */
export async function stockDeBodegaAction(
  businessId: string,
): Promise<Record<string, number>> {
  try {
    const sedes = await consultarAbastecimiento<SedePos[]>(businessId, "sedes");
    const planta = sedes.find((s) => /planta|bodega/i.test(s.sede));
    if (!planta) return {};
    const inv = await consultarAbastecimiento<InventarioDeLaSemana>(
      businessId,
      "inventario",
      {
        sede: planta.idalmacen,
      },
    );
    const stock: Record<string, number> = {};
    for (const p of inv.productos)
      stock[String(p.idproducto)] = p.existencia_pos ?? p.kardex_saldo ?? 0;
    return stock;
  } catch {
    return {};
  }
}

/** El inventario de la sede en una semana de pedido (domingo a domingo). */
export async function inventarioDeLaSemanaAction(
  businessId: string,
  filtros: { sede: string; desde?: string },
): Promise<Resultado<InventarioDeLaSemana>> {
  try {
    const datos = await consultarAbastecimiento<InventarioDeLaSemana>(
      businessId,
      "inventario",
      filtros,
    );
    return { ok: true, datos };
  } catch (e) {
    return { ok: false, message: motivo(e) };
  }
}

export async function limitesDeStockAction(
  businessId: string,
  sede: string,
): Promise<Resultado<LimiteDeStock[]>> {
  try {
    return { ok: true, datos: await getLimitesDeStock(businessId, sede) };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudieron leer los mínimos y máximos.",
    };
  }
}

export async function guardarLimitesAction(
  businessId: string,
  sede: string,
  filas: {
    productRef: string;
    productName: string | null;
    min: number | null;
    max: number | null;
    enabled?: boolean;
    counted?: boolean;
  }[],
): Promise<Resultado<{ guardados: number; quitados: number }>> {
  try {
    return {
      ok: true,
      datos: await saveLimitesDeStock(businessId, sede, filas),
    };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudieron guardar los mínimos y máximos.",
    };
  }
}

/** Cambia un insumo del maestro (modalidad, limites por categoria, frecuencia, unidades). */
export async function guardarInsumoDelMaestroAction(
  businessId: string,
  insumo: Parameters<typeof guardarInsumoDelMaestro>[1],
): Promise<Resultado<import("@/types").InsumoDelMaestro>> {
  try {
    const datos = await guardarInsumoDelMaestro(businessId, insumo);
    revalidatePath("/stock/maestro");
    revalidatePath("/abastecimiento");
    return { ok: true, datos };
  } catch (e) {
    return { ok: false, message: motivo(e) };
  }
}

/** La categoria (AAA, AA, A) de una sede; null la quita. */
export async function guardarCategoriaDeSedeAction(
  businessId: string,
  nombre: string,
  categoria: string | null,
): Promise<Resultado<{ nombre: string; categoria: import("@/types").CategoriaDeSede }[]>> {
  try {
    const datos = await guardarCategoriaDeSede(businessId, nombre, categoria);
    revalidatePath("/stock/maestro");
    return { ok: true, datos };
  } catch (e) {
    return { ok: false, message: motivo(e) };
  }
}

// ---------- Recepcion de proveedor (spec recepcion-de-proveedor.md) ----------

async function deRecepcion<T>(
  llamada: () => Promise<T>,
  porDefecto: string,
): Promise<Resultado<T>> {
  try {
    const datos = await llamada();
    return { ok: true, datos };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
  }
}

export async function proveedoresDeRecepcionAction(
  businessId: string,
): Promise<Resultado<ProveedorDeRecepcion[]>> {
  return deRecepcion(() => getProveedoresDeRecepcion(businessId), "No se pudieron leer los proveedores.");
}

export async function insumosDeRecepcionAction(
  businessId: string,
): Promise<Resultado<InsumoDeRecepcion[]>> {
  return deRecepcion(() => getInsumosDeRecepcion(businessId), "No se pudieron leer los insumos.");
}

export async function recepcionesRecientesAction(
  businessId: string,
  sede: string,
): Promise<Resultado<RecepcionDeProveedor[]>> {
  return deRecepcion(
    () => getRecepcionesRecientes(businessId, sede),
    "No se pudieron leer las recepciones.",
  );
}

/** La foto o el PDF de la factura: crea la recepcion y Mezzi la lee (REC-04). */
export async function subirFacturaDeRecepcionAction(
  businessId: string,
  formulario: FormData,
): Promise<Resultado<RecepcionDeProveedor>> {
  const sede = formulario.get("sede");
  const archivo = formulario.get("file");
  if (typeof sede !== "string" || !sede) return { ok: false, message: "Elige la sede." };
  if (!(archivo instanceof File) || archivo.size === 0)
    return { ok: false, message: "Elige una foto o un PDF." };
  return deRecepcion(
    () => subirFacturaDeRecepcion(businessId, sede, archivo),
    "No se pudo subir la factura.",
  );
}

/** REC-14: el numero de la entrada del POS con la foto del desprendible. */
export async function registrarRecepcionEnElPosAction(
  businessId: string,
  id: string,
  formulario: FormData,
): Promise<Resultado<RecepcionDeProveedor>> {
  const numero = formulario.get("posNumber");
  const archivo = formulario.get("file");
  if (typeof numero !== "string" || !numero.trim())
    return { ok: false, message: "Escribe el número de la entrada que dio el POS." };
  if (!(archivo instanceof File) || archivo.size === 0)
    return { ok: false, message: "Sube la foto del desprendible del POS." };
  return deRecepcion(
    () => registrarRecepcionEnElPos(businessId, id, numero.trim(), archivo),
    "No se pudo registrar la compra.",
  );
}

/** REC-15: el enlace al PDF de soporte; si no se armó al registrar, el servidor lo arma ahora. */
export async function soporteDeRecepcionAction(
  businessId: string,
  id: string,
): Promise<Resultado<{ url: string }>> {
  return deRecepcion(() => getSoporteDeRecepcion(businessId, id), "No se pudo armar el soporte.");
}

export async function verRecepcionAction(
  businessId: string,
  id: string,
): Promise<Resultado<RecepcionDeProveedor>> {
  return deRecepcion(() => getRecepcionDeProveedor(businessId, id), "No se pudo abrir la recepción.");
}

export async function guardarFacturaDeRecepcionAction(
  businessId: string,
  id: string,
  factura: FacturaDeRecepcion,
): Promise<Resultado<RecepcionDeProveedor>> {
  return deRecepcion(
    () => guardarFacturaDeRecepcion(businessId, id, factura),
    "No se pudo guardar la factura.",
  );
}

export async function agregarLineaDeRecepcionAction(
  businessId: string,
  id: string,
  linea: LineaParaRecepcion,
): Promise<Resultado<RecepcionDeProveedor>> {
  return deRecepcion(
    () => agregarLineaDeRecepcion(businessId, id, linea),
    "No se pudo agregar la línea.",
  );
}

export async function corregirLineaDeRecepcionAction(
  businessId: string,
  id: string,
  lineaId: string,
  linea: LineaParaRecepcion,
): Promise<Resultado<RecepcionDeProveedor>> {
  return deRecepcion(
    () => corregirLineaDeRecepcion(businessId, id, lineaId, linea),
    "No se pudo guardar la línea.",
  );
}

export async function quitarLineaDeRecepcionAction(
  businessId: string,
  id: string,
  lineaId: string,
): Promise<Resultado<RecepcionDeProveedor>> {
  return deRecepcion(
    () => quitarLineaDeRecepcion(businessId, id, lineaId),
    "No se pudo quitar la línea.",
  );
}

/** Recibir (REC-12). */
export async function recibirRecepcionAction(
  businessId: string,
  id: string,
): Promise<Resultado<RecepcionDeProveedor>> {
  return deRecepcion(
    () => recibirRecepcionDeProveedor(businessId, id),
    "No se pudo recibir. Intenta de nuevo.",
  );
}

export async function anularRecepcionAction(
  businessId: string,
  id: string,
  razon: string,
): Promise<Resultado<RecepcionDeProveedor>> {
  if (!razon.trim()) return { ok: false, message: "Escribe por qué se anula." };
  return deRecepcion(
    () => anularRecepcionDeProveedor(businessId, id, razon.trim()),
    "No se pudo anular.",
  );
}

// ---------- Configuracion de la recepcion de proveedor (REC-02, REC-03) ----------

export async function sedesDeRecepcionAction(
  businessId: string,
): Promise<Resultado<SedeDeRecepcion[]>> {
  return deRecepcion(() => getSedesDeRecepcion(businessId), "No se pudieron leer las sedes que reciben.");
}

/** Habilitar o quitar una sede para recibir proveedor con foto de la factura. */
export async function habilitarSedeDeRecepcionAction(
  businessId: string,
  sede: string,
  sedeName: string,
  recibe: boolean,
): Promise<Resultado<SedeDeRecepcion[]>> {
  const r = await deRecepcion(
    () => habilitarSedeDeRecepcion(businessId, sede, sedeName, recibe),
    "No se pudo cambiar la sede.",
  );
  if (r.ok) {
    revalidatePath("/stock");
    revalidatePath("/abastecimiento");
  }
  return r;
}

/** Crear (sin id) o cambiar un proveedor. */
export async function guardarProveedorDeRecepcionAction(
  businessId: string,
  proveedor: ProveedorParaGuardar,
  id?: string,
): Promise<Resultado<ProveedorDeRecepcion>> {
  const r = await deRecepcion(
    () => guardarProveedorDeRecepcion(businessId, proveedor, id),
    "No se pudo guardar el proveedor.",
  );
  if (r.ok) {
    revalidatePath("/stock");
    revalidatePath("/abastecimiento");
  }
  return r;
}
