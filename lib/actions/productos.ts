"use server";

import { revalidatePath } from "next/cache";

import {
  assignProductsToCategory,
  BackendError,
  createProduct,
  deleteProduct,
  confirmImport,
  reviewImport,
  variantesDesdeExcel,
  listProductIds,
  listProductsPage,
  productosEnLote,
  publishProduct,
  simulateNewProduct,
  simulateProduct,
  updateProduct,
  addProductImage,
  setProductCollections,
  setProductImages,
  uploadProductImage,
  uploadTechnicalSheetFile,
  deleteTechnicalSheetFile,
  readTechnicalSheet,
} from "@/lib/api";
import {
  descripcionParaGuardar,
  MAX_DESCRIPCION,
} from "@/lib/descripcion-producto";
import { gramosDe } from "@/lib/envios";
import { centavos } from "@/lib/precio-del-formulario";
import { atributosDe } from "@/lib/productos-ficha";
import type {
  AccionEnLote,
  FiltroDeCatalogo,
  PlanDeVariantes,
  ResultadoEnLote,
} from "@/lib/api";
import type {
  ConfirmacionDeImportacion,
  Product,
  RevisionDeImportacion,
  ProductInput,
  ProductPage,
  ProductPromotion,
  ProductUnit,
  PromotionInput,
} from "@/types";

const RUTAS = ["/productos", "/admin/productos"];

/** El tope del modo de uso, el mismo que el backend (Product.MAX_MODO_DE_USO, V224). */
const MAX_MODO_DE_USO = 2000;

/** El tope de la ficha tecnica, el mismo que el backend (Product.MAX_FICHA_TECNICA, V342). */
const MAX_FICHA_TECNICA = 5000;

function revalidarProductos() {
  for (const r of RUTAS) revalidatePath(r);
}

export interface ProductoState {
  error?: string;
  fieldErrors?: Record<string, string>;
  guardadoAt?: number;
  /** El producto quedo guardado pero la foto o las colecciones no: por que, y a cual volver. */
  aviso?: string;
  productoId?: string;
  /** El codigo del backend cuando no se guardo (PROMOCION_INVALIDADA_POR_PRECIO...). */
  code?: string;
  /** Lo que quedo, como lo devolvio el servidor: la pantalla no lo recalcula. */
  resultado?: ResultadoDelGuardado;
}

export interface ResultadoDelGuardado {
  priceCents: number;
  effectivePriceCents: number | null;
  promotion: ProductPromotion | null;
}

function resultadoDe(p: Product): ResultadoDelGuardado {
  return {
    priceCents: p.priceCents,
    effectivePriceCents: p.effectivePriceCents ?? null,
    promotion: p.promotion ?? null,
  };
}

/**
 * La cantidad en inventario como la escribe la gente.
 *
 * Vacio es "no llevo inventario" y viaja como null: el backend no controla
 * stock y el producto sale como disponible. Cero es distinto —hay control y
 * no queda nada—, por eso no se confunde con vacio. Negativos, decimales o
 * letras no son una cantidad.
 */
function cantidad(valor: string): number | null | "invalido" {
  const limpio = valor.trim();
  if (limpio === "") return null;
  if (!/^\d+$/.test(limpio)) return "invalido";

  const n = Number(limpio);
  return Number.isSafeInteger(n) ? n : "invalido";
}

function texto(formData: FormData, campo: string): string | null {
  const v = String(formData.get(campo) ?? "").trim();
  return v === "" ? null : v;
}

/**
 * Lo que se decidio sobre la promocion del producto al cambiarle el precio
 * (spec de promociones, F5), si se decidio algo. Sin el campo es KEEP: el
 * cuerpo va como siempre, y un precio que la invalide vuelve con 409
 * PROMOCION_INVALIDADA_POR_PRECIO para que la pantalla pregunte.
 */
function decisionDePromocion(
  formData: FormData,
): Pick<ProductInput, "promotionAction" | "promotion"> | "invalido" {
  const accion = String(formData.get("promotionAction") ?? "");
  if (accion === "") return {};
  if (accion === "KEEP" || accion === "REMOVE") return { promotionAction: accion };
  if (accion !== "SET") return "invalido";
  try {
    const promotion = JSON.parse(String(formData.get("promotion") ?? "")) as PromotionInput | null;
    if (!promotion || typeof promotion !== "object") return "invalido";
    return { promotionAction: "SET", promotion };
  } catch {
    return "invalido";
  }
}

/** El cuerpo para el backend, o lo que hay que corregir en el formulario. */
function cuerpoDelFormulario(
  formData: FormData,
): { cuerpo: ProductInput } | { fieldErrors: Record<string, string> } {
  const title = String(formData.get("title") ?? "").trim();
  if (title === "")
    return { fieldErrors: { title: "Ponle un nombre al producto" } };

  const precio = centavos(String(formData.get("priceCents") ?? ""));
  if (precio === "invalido") {
    return {
      fieldErrors: { priceCents: "Escribe solo el numero, por ejemplo 50.000" },
    };
  }

  const oferta = centavos(String(formData.get("salePriceCents") ?? ""));
  if (oferta === "invalido") {
    return {
      fieldErrors: { salePriceCents: "Escribe solo el numero, o dejalo vacio" },
    };
  }

  // Se avisa aqui en vez de dejar que el dominio lo ignore en silencio. El
  // backend descarta una oferta que no rebaja -y hace bien, tachar 100.000
  // para ensenar 120.000 enganaria al cliente-, pero si la pantalla no lo
  // dice, quien la escribio cree que la guardo.
  if (precio !== null && oferta !== null && oferta >= precio) {
    return {
      fieldErrors: {
        salePriceCents:
          "La oferta tiene que ser MENOR que el precio, si no no es oferta",
      },
    };
  }

  const stock = cantidad(String(formData.get("stockQuantity") ?? ""));
  if (stock === "invalido") {
    return { fieldErrors: { stockQuantity: "Pon una cantidad valida" } };
  }

  // El stock con que se abrio el formulario: si no cambio, el backend no lo
  // escribe y no pisa una venta que entro mientras tanto.
  const stockAnterior = formData.has("previousStockQuantity")
    ? cantidad(String(formData.get("previousStockQuantity") ?? ""))
    : undefined;

  // El costo solo viaja si el formulario lo tiene: otro formulario que no lo
  // pregunta no lo borra.
  const conCosto = formData.has("unitCostCents");
  const costo = conCosto ? centavos(String(formData.get("unitCostCents") ?? "")) : null;
  if (costo === "invalido") {
    return {
      fieldErrors: { unitCostCents: "Escribe solo el numero, o dejalo vacio" },
    };
  }

  // Vacio = no se sabe cuanto pesa (y borra el que hubiera), como el stock.
  const pesoEscrito = String(formData.get("weightKg") ?? "").trim();
  const peso = pesoEscrito === "" ? null : gramosDe(pesoEscrito);
  if (pesoEscrito !== "" && peso === null) {
    return { fieldErrors: { weightKg: "Escribe el peso en kilos, por ejemplo 0,25 o 2" } };
  }

  const atributos = atributosDe(String(formData.get("attributes") ?? "[]"));
  if (atributos === "invalido") {
    return {
      fieldErrors: {
        attributes: "Revisa los atributos: cada uno necesita nombre y valor",
      },
    };
  }

  // Limpia aqui tambien (el backend lo vuelve a hacer) para medirla como se
  // va a guardar: el formato cuenta, y pasada del limite el backend la rechaza.
  const descripcion = descripcionParaGuardar(
    String(formData.get("description") ?? ""),
  );
  if (descripcion && descripcion.length > MAX_DESCRIPCION) {
    return {
      fieldErrors: {
        description: `La descripcion es muy larga: maximo ${MAX_DESCRIPCION} caracteres contando el formato`,
      },
    };
  }

  // Desde el panel llega el HTML ya limpio del editor (como la descripcion) y el
  // formato cuenta para el limite. Si llega texto plano, los saltos \r\n del
  // navegador se guardan como \n y no cuentan doble. Se mide aqui.
  const modoDeUso = String(formData.get("usageInstructions") ?? "").replace(/\r\n?/g, "\n").trim();
  if (modoDeUso.length > MAX_MODO_DE_USO) {
    return {
      fieldErrors: {
        usageInstructions: `El modo de uso es muy largo: maximo ${MAX_MODO_DE_USO} caracteres contando el formato`,
      },
    };
  }

  // Igual que el modo de uso.
  const fichaTecnica = String(formData.get("technicalSheet") ?? "").replace(/\r\n?/g, "\n").trim();
  if (fichaTecnica.length > MAX_FICHA_TECNICA) {
    return {
      fieldErrors: {
        technicalSheet: `La ficha técnica es muy larga: maximo ${MAX_FICHA_TECNICA} caracteres contando el formato`,
      },
    };
  }

  const decision = decisionDePromocion(formData);
  if (decision === "invalido") {
    return { fieldErrors: { promotion: "Revisa la promocion: no se pudo leer" } };
  }

  const cuerpo: ProductInput = {
    sku: texto(formData, "sku"),
    title,
    description: descripcion,
    priceCents: precio ?? 0,
    salePriceCents: oferta,
    category: texto(formData, "category"),
    available: formData.get("available") === "on",
    stockQuantity: stock,
    brand: texto(formData, "brand"),
    unit: (texto(formData, "unit") ?? "UNIDAD") as ProductUnit,
    attributes: atributos,
    weightGrams: peso,
    // Siempre se manda: vacio lo quita (null en el backend es "no tocar").
    usageInstructions: modoDeUso,
    technicalSheet: fichaTecnica,
    ...decision,
    ...(conCosto ? { unitCostCents: costo, unitCostProvided: true } : {}),
    // Informado aunque sea null: la ficha se abrio sin control. Asi, si
    // mientras tanto alguien empezo a llevar el stock, guardar la ficha no se
    // lo quita.
    ...(stockAnterior !== undefined && stockAnterior !== "invalido"
      ? { previousStockQuantity: stockAnterior, previousStockProvided: true }
      : {}),
  };
  return { cuerpo };
}

export async function guardarProductoAction(
  businessId: string,
  productId: string | null,
  _prev: ProductoState,
  formData: FormData,
): Promise<ProductoState> {
  const leido = cuerpoDelFormulario(formData);
  if ("fieldErrors" in leido) return { fieldErrors: leido.fieldErrors };
  const { cuerpo } = leido;

  let guardado;
  try {
    guardado = productId
      ? await updateProduct(businessId, productId, cuerpo)
      : await createProduct(businessId, cuerpo);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message, code: e.code };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  // El nombre de la categoria ya la enlaza. El id solo viene cuando dos se
  // llaman igual en ramas distintas ("Kits"), y entonces dice cual de las dos.
  const categoryId = texto(formData, "categoryId");
  let avisoDeLaCategoria: string | null = null;
  if (categoryId) {
    try {
      await assignProductsToCategory(businessId, categoryId, [guardado.id]);
    } catch (e) {
      avisoDeLaCategoria = `El producto se guardo, pero revisa su subcategoria: ${e instanceof BackendError ? e.message : "no se pudo asignar."}`;
    }
  }

  // El archivo de la ficha tecnica, despues de guardar por lo mismo que las
  // fotos. Si falla se sigue con lo demas y se avisa al final.
  const avisoDelArchivo = await guardarArchivoDeFicha(businessId, guardado.id, formData);
  const avisoDeLaFicha = [avisoDeLaCategoria, avisoDelArchivo].filter(Boolean).join(" ") || null;
  const conLaFicha = (aviso: string) => (avisoDeLaFicha ? `${aviso} ${avisoDeLaFicha}` : aviso);

  // La foto va DESPUES de guardar: al crear todavia no hay id al que pegarla.
  // Si falla, el producto YA quedo: devolver un error a secas hacia que el
  // reintento creara otro igual. Se avisa y se manda a editarlo, donde
  // subirla de nuevo no duplica nada.
  //
  // Galeria (16 oct 2026): "fotosOrden" es el orden final, con "k:<clave>"
  // para las que ya tenia y "n:<i>" para la i-esima nueva de "fotosNuevas".
  // Primero se dejan las guardadas (quita las que se borraron), luego se
  // suben las nuevas al final y, si el orden lo pide, se reordena con las
  // claves que devolvio la subida.
  if (formData.has("fotosOrden")) {
    try {
      await guardarGaleria(businessId, guardado.id, formData);
    } catch (e) {
      revalidarProductos();
      return {
        guardadoAt: Date.now(),
        productoId: guardado.id,
        aviso: conLaFicha(`El producto se guardo, pero las fotos no del todo: ${e instanceof BackendError ? e.message : "no se pudieron subir."}`),
      };
    }
  } else {
    const foto = formData.get("image");
    if (foto instanceof File && foto.size > 0) {
      try {
        await uploadProductImage(businessId, guardado.id, foto);
      } catch (e) {
        revalidarProductos();
        return {
          guardadoAt: Date.now(),
          productoId: guardado.id,
          aviso: conLaFicha(`El producto se guardo, pero la foto no: ${e instanceof BackendError ? e.message : "no se pudo subir."}`),
        };
      }
    }
  }

  // Las colecciones van despues por lo mismo que la foto: al crear no hay id.
  // Solo si el formulario las trae (el campo existe aunque este vacio).
  if (formData.has("collectionIds")) {
    let ids: string[] = [];
    try {
      const v = JSON.parse(String(formData.get("collectionIds")));
      ids = Array.isArray(v) ? v.map(String) : [];
    } catch {
      ids = [];
    }
    try {
      await setProductCollections(businessId, guardado.id, ids);
    } catch (e) {
      revalidarProductos();
      return {
        guardadoAt: Date.now(),
        productoId: guardado.id,
        aviso: conLaFicha(`El producto se guardo, pero sus colecciones no: ${e instanceof BackendError ? e.message : "intenta de nuevo."}`),
      };
    }
  }

  revalidarProductos();
  if (avisoDeLaFicha) return { guardadoAt: Date.now(), productoId: guardado.id, aviso: avisoDeLaFicha };
  return { guardadoAt: Date.now(), resultado: resultadoDe(guardado) };
}

/** Sube el archivo nuevo de la ficha tecnica, o quita el que habia. El aviso si no se pudo. */
async function guardarArchivoDeFicha(
  businessId: string,
  productId: string,
  formData: FormData,
): Promise<string | null> {
  const archivo = formData.get("technicalSheetFile");
  try {
    if (archivo instanceof File && archivo.size > 0) {
      await uploadTechnicalSheetFile(businessId, productId, archivo);
    } else if (formData.get("technicalSheetFileRemoved") === "1") {
      await deleteTechnicalSheetFile(businessId, productId);
    }
    return null;
  } catch (e) {
    return `El producto se guardo, pero el archivo de la ficha técnica no: ${e instanceof BackendError ? e.message : "intenta de nuevo."}`;
  }
}

/**
 * Lee la ficha tecnica de un archivo y devuelve el texto que se propone para el
 * campo. No guarda nada: el negocio lo revisa y guarda el producto.
 */
export async function leerFichaTecnicaAction(
  businessId: string,
  formData: FormData,
): Promise<{ texto: string | null; aviso: string | null; error?: string }> {
  const archivo = formData.get("file");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { texto: null, aviso: null, error: "El archivo está vacío." };
  }
  try {
    const leida = await readTechnicalSheet(businessId, archivo, String(formData.get("product") ?? "").trim());
    return { texto: descripcionParaGuardar(leida.text), aviso: leida.notice };
  } catch (e) {
    return {
      texto: null,
      aviso: null,
      error: e instanceof BackendError ? e.message : "No se pudo leer el archivo. Intenta de nuevo.",
    };
  }
}

export type Simulacion =
  | { ok: true; resultado: ResultadoDelGuardado }
  | { ok: false; error: string; code?: string; fieldErrors?: Record<string, string> };

/**
 * Lo que dejaria guardar este formulario, sin guardar: el precio y la
 * promocion que quedarian, calculados por el servidor con las mismas reglas
 * que al guardar, o el mismo error que daria guardar (F5).
 *
 * @param productId null para un producto que todavia no existe: lo que dejaria crearlo (F8)
 */
export async function simularProductoAction(
  businessId: string,
  productId: string | null,
  formData: FormData,
): Promise<Simulacion> {
  const leido = cuerpoDelFormulario(formData);
  if ("fieldErrors" in leido) {
    return { ok: false, error: "Revisa el formulario", fieldErrors: leido.fieldErrors };
  }
  try {
    const simulado = productId
      ? await simulateProduct(businessId, productId, leido.cuerpo)
      : await simulateNewProduct(businessId, leido.cuerpo);
    return { ok: true, resultado: resultadoDe(simulado) };
  } catch (e) {
    if (e instanceof BackendError) return { ok: false, error: e.message, code: e.code };
    return { ok: false, error: "No se pudo calcular. Intenta de nuevo." };
  }
}

/**
 * Una pagina de la tabla de Productos. La pide la tabla al cambiar de pagina o
 * de filtro; no revalida nada, solo lee.
 */
export async function cargarProductosAction(
  businessId: string,
  filtro: FiltroDeCatalogo,
  pagina: { page: number; size: number },
): Promise<{ ok: true; pagina: ProductPage } | { ok: false; message: string }> {
  try {
    return {
      ok: true,
      pagina: await listProductsPage(businessId, filtro, pagina),
    };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudieron cargar los productos.",
    };
  }
}

/** Los ids de todo lo que cumple el filtro, para "seleccionar todos". */
export async function idsDeProductosAction(
  businessId: string,
  filtro: FiltroDeCatalogo,
): Promise<{ ok: true; ids: string[] } | { ok: false; message: string }> {
  try {
    return { ok: true, ids: await listProductIds(businessId, filtro) };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BackendError
          ? e.message
          : "No se pudo seleccionar el resultado.",
    };
  }
}

export async function publicarProductoAction(
  businessId: string,
  productId: string,
  published: boolean,
): Promise<{ error?: string }> {
  try {
    await publishProduct(businessId, productId, published);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo cambiar. Intenta de nuevo." };
  }
  revalidarProductos();
  return {};
}

/**
 * Una tanda de la seleccion de la tabla (hasta 500). La pantalla manda el
 * total en varias tandas para poder decir cuanto lleva.
 */
export async function productosEnLoteAction(
  businessId: string,
  accion: AccionEnLote,
  ids: string[],
): Promise<{ error?: string; resultado?: ResultadoEnLote }> {
  try {
    const resultado = await productosEnLote(businessId, accion, ids);
    revalidarProductos();
    return { resultado };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return {
      error: "No se pudo aplicar a los seleccionados. Intenta de nuevo.",
    };
  }
}

export async function borrarProductoAction(
  businessId: string,
  productId: string,
): Promise<{ error?: string }> {
  try {
    await deleteProduct(businessId, productId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo borrar. Intenta de nuevo." };
  }
  revalidarProductos();
  return {};
}

export type RevisionState =
  | { ok: true; revision: RevisionDeImportacion }
  | { ok: false; error: string; code?: string };

/**
 * La revision del CSV antes de escribir (F6): que entra solo, que pide una
 * decision sobre la promocion de un producto y que no entra. No guarda nada.
 * Con `decisions` (JSON) y `rows` simula esas decisiones en el servidor, con
 * las mismas reglas que al confirmar.
 */
export async function revisarImportacionAction(
  businessId: string,
  formData: FormData,
): Promise<RevisionState> {
  const archivo = formData.get("file");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { ok: false, error: "Elige un archivo CSV." };
  }
  const body = new FormData();
  body.append("file", archivo);
  const decisiones = formData.get("decisions");
  if (typeof decisiones === "string" && decisiones !== "") body.append("decisions", decisiones);
  for (const fila of formData.getAll("rows")) body.append("rows", String(fila));

  try {
    return { ok: true, revision: await reviewImport(businessId, body) };
  } catch (e) {
    if (e instanceof BackendError) return { ok: false, error: e.message, code: e.code };
    return { ok: false, error: "No se pudo revisar el archivo. Intenta de nuevo." };
  }
}

export type ConfirmacionState =
  | { ok: true; resultado: ConfirmacionDeImportacion }
  /** retryAfter: segundos que el backend pide esperar antes de reintentar (CONFIRMACION_EN_CURSO, F9). */
  | { ok: false; error: string; code?: string; retryAfter?: number };

/**
 * Aplica el CSV revisado con las decisiones (F6). El servidor vuelve a
 * revisar cada fila contra lo guardado ahora; la llave hace que un reintento
 * de la misma confirmacion no aplique nada dos veces.
 */
export async function confirmarImportacionAction(
  businessId: string,
  formData: FormData,
): Promise<ConfirmacionState> {
  const archivo = formData.get("file");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { ok: false, error: "Elige un archivo CSV." };
  }
  const body = new FormData();
  body.append("file", archivo);
  for (const campo of ["revision", "decisions", "confirmationKey"]) {
    body.append(campo, String(formData.get(campo) ?? ""));
  }

  try {
    const resultado = await confirmImport(businessId, body);
    revalidarProductos();
    return { ok: true, resultado };
  } catch (e) {
    if (e instanceof BackendError) {
      return e.retryAfter == null
        ? { ok: false, error: e.message, code: e.code }
        : { ok: false, error: e.message, code: e.code, retryAfter: e.retryAfter };
    }
    return { ok: false, error: "No se pudo confirmar. Intenta de nuevo: lo que ya entro no se repite." };
  }
}

async function guardarGaleria(
  businessId: string,
  productId: string,
  formData: FormData,
) {
  let orden: string[] = [];
  try {
    const v = JSON.parse(String(formData.get("fotosOrden") ?? "[]"));
    orden = Array.isArray(v) ? v.map(String) : [];
  } catch {
    orden = [];
  }
  const nuevas = formData
    .getAll("fotosNuevas")
    .filter((f): f is File => f instanceof File && f.size > 0);
  const guardadas = orden
    .filter((o) => o.startsWith("k:"))
    .map((o) => o.slice(2));

  let producto = await setProductImages(businessId, productId, guardadas);
  const claveDeNueva = new Map<number, string>();
  for (let i = 0; i < nuevas.length; i++) {
    const antes = new Set((producto.images ?? []).map((f) => f.key));
    producto = await addProductImage(businessId, productId, nuevas[i]);
    const nueva = (producto.images ?? [])
      .map((f) => f.key)
      .find((k) => !antes.has(k));
    if (nueva) claveDeNueva.set(i, nueva);
  }
  const final = orden
    .map((o) =>
      o.startsWith("k:") ? o.slice(2) : claveDeNueva.get(Number(o.slice(2))),
    )
    .filter((k): k is string => !!k);
  const actual = (producto.images ?? []).map((f) => f.key);
  if (final.length === actual.length && final.some((k, i) => k !== actual[i])) {
    await setProductImages(businessId, productId, final);
  }
}

/**
 * Variantes desde el Excel del sistema del negocio (Lucia). Con `aplicar`
 * vacio solo devuelve el plan; con los grupos elegidos, los aplica.
 */
export async function variantesDesdeExcelAction(
  businessId: string,
  formData: FormData,
): Promise<
  { ok: true; plan: PlanDeVariantes } | { ok: false; message: string }
> {
  const archivo = formData.get("file");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { ok: false, message: "Elige el Excel de productos." };
  }
  const aplicar = formData.get("aplicar") === "true";
  const grupos = formData.getAll("grupos").map(String);
  const nuevos = formData.get("nuevos") === "true";
  if (aplicar && grupos.length === 0) {
    return { ok: false, message: "Marca al menos un producto para agrupar." };
  }
  try {
    const plan = await variantesDesdeExcel(
      businessId,
      archivo,
      aplicar,
      grupos,
      nuevos,
    );
    if (aplicar) revalidarProductos();
    return { ok: true, plan };
  } catch (e) {
    if (e instanceof BackendError) return { ok: false, message: e.message };
    return {
      ok: false,
      message: "No se pudo leer el Excel. Intenta de nuevo.",
    };
  }
}
