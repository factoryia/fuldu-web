"use server";

import { revalidatePath } from "next/cache";

import {
  assignCustomerAgent,
  BackendError,
  createCustomer,
  createCustomerType,
  customerCommercialDetails,
  customerTypeHistory,
  customersFromConversations,
  customersToBroadcastList,
  deleteCustomer,
  deleteCustomerType,
  approveTypeSuggestion,
  getTypeSuggestion,
  importCustomers,
  listCustomerOrders,
  listTypeSuggestions,
  previewCustomerImport,
  rejectTypeSuggestion,
  renameCustomerType,
  updateCustomer,
  updateCustomerType,
  type CustomerInput,
  type CustomerSelection,
} from "@/lib/api";
import {
  criterioParaGuardar,
  LARGO_MAXIMO_DEL_CRITERIO,
  largoDelCriterio,
} from "@/lib/criterio-de-etiquetas";
import type {
  Customer,
  CustomerAgentAssignment,
  CustomerCommercialDetails,
  CustomerBroadcastList,
  CustomerImportPreview,
  CustomerImportResult,
  CustomerType,
  CustomerTypeAssignment,
  CustomerTypeSuggestionDetail,
  CustomerTypeSuggestionPage,
  CustomersFromChats,
  EstadoDeSugerencia,
  ModoDeClasificacion,
  Order,
} from "@/types";

/**
 * Tienda > Clientes. Cada escritura revalida la pantalla; lo que no se pudo
 * hacer vuelve con el motivo del backend ("Ya hay un cliente con ese
 * telefono: Ana."), que es lo que hay que ensenar.
 */

export type Resultado<T> = { ok: true; valor: T } | { ok: false; mensaje: string };

const RUTA = "/admin/clientes";

async function intentar<T>(hacer: () => Promise<T>, porDefecto: string, revalidar: string[] = [RUTA]): Promise<Resultado<T>> {
  try {
    const valor = await hacer();
    for (const r of revalidar) revalidatePath(r);
    return { ok: true, valor };
  } catch (e) {
    return { ok: false, mensaje: e instanceof BackendError ? e.message : porDefecto };
  }
}

export async function crearClienteAction(businessId: string, datos: CustomerInput): Promise<Resultado<Customer>> {
  return intentar(() => createCustomer(businessId, datos), "No se pudo crear el cliente.");
}

export async function editarClienteAction(
  businessId: string,
  customerId: string,
  datos: CustomerInput,
): Promise<Resultado<Customer>> {
  return intentar(() => updateCustomer(businessId, customerId, datos), "No se pudo guardar el cliente.");
}

export async function borrarClienteAction(businessId: string, customerId: string): Promise<Resultado<null>> {
  return intentar(async () => {
    await deleteCustomer(businessId, customerId);
    return null;
  }, "No se pudo eliminar el cliente.");
}

/** Con criterio y modo opcionales (V275); sin ellos, sin criterio y en OFF. */
export async function crearTipoAction(
  businessId: string,
  nombre: string,
  opciones: { criterio?: string; modo?: ModoDeClasificacion; exigeAutorizacion?: boolean } = {},
): Promise<Resultado<CustomerType>> {
  const criterio = criterioParaGuardar(opciones.criterio);
  if (criterio && largoDelCriterio(criterio) > LARGO_MAXIMO_DEL_CRITERIO) {
    return { ok: false, mensaje: `El criterio no puede pasar de ${LARGO_MAXIMO_DEL_CRITERIO} caracteres.` };
  }
  return intentar(
    () =>
      createCustomerType(businessId, nombre, {
        criteria: criterio,
        mode: opciones.modo,
        requiresAuthorization: opciones.exigeAutorizacion,
      }),
    "No se pudo crear el tipo.",
  );
}

/**
 * Nombre, criterio y modo de un tipo (V275). Un criterio en blanco se quita.
 * No le cambia el tipo a ningun cliente ni ningun precio.
 */
export async function actualizarTipoAction(
  businessId: string,
  tipoId: string,
  cambios: { nombre: string; criterio: string; modo: ModoDeClasificacion; exigeAutorizacion?: boolean },
): Promise<Resultado<CustomerType>> {
  const criterio = criterioParaGuardar(cambios.criterio);
  if (criterio && largoDelCriterio(criterio) > LARGO_MAXIMO_DEL_CRITERIO) {
    return { ok: false, mensaje: `El criterio no puede pasar de ${LARGO_MAXIMO_DEL_CRITERIO} caracteres.` };
  }
  return intentar(
    () =>
      updateCustomerType(businessId, tipoId, {
        name: cambios.nombre,
        criteria: criterio ?? "",
        mode: cambios.modo,
        requiresAuthorization: cambios.exigeAutorizacion,
      }),
    "No se pudo guardar el tipo.",
  );
}

/**
 * Los pedidos VINCULADOS al cliente (V295): los que se verificaron por el canal, por el equipo o por su cuenta. Solo
 * lee, no revalida nada.
 */
export async function pedidosDelClienteAction(businessId: string, customerId: string): Promise<Resultado<Order[]>> {
  return intentar(() => listCustomerOrders(businessId, customerId), "No se pudieron cargar los pedidos.", []);
}

/** Los datos comerciales opcionales que compartio tras una compra mayorista (Fase 3): solo lee. */
export async function datosComercialesAction(
  businessId: string,
  customerId: string,
): Promise<Resultado<CustomerCommercialDetails[]>> {
  return intentar(
    () => customerCommercialDetails(businessId, customerId),
    "No se pudieron cargar los datos comerciales.",
    [],
  );
}

/** El historial de tipo de un cliente: solo lee, no revalida nada. */
export async function historialDeTipoAction(
  businessId: string,
  customerId: string,
): Promise<Resultado<CustomerTypeAssignment[]>> {
  return intentar(() => customerTypeHistory(businessId, customerId), "No se pudo cargar el historial.", []);
}

/**
 * Las sugerencias de clasificacion de la IA (V285): solo lee, no revalida.
 */
export async function listarSugerenciasAction(
  businessId: string,
  filtros: { estado?: EstadoDeSugerencia | "ALL"; tipoId?: string; pagina?: number } = {},
): Promise<Resultado<CustomerTypeSuggestionPage>> {
  return intentar(
    () =>
      listTypeSuggestions(businessId, {
        status: filtros.estado ?? "PROPOSED",
        type: filtros.tipoId || undefined,
        page: filtros.pagina,
        size: 25,
      }),
    "No se pudieron cargar las sugerencias.",
    [],
  );
}

export async function detalleDeSugerenciaAction(
  businessId: string,
  sugerenciaId: string,
): Promise<Resultado<CustomerTypeSuggestionDetail>> {
  return intentar(() => getTypeSuggestion(businessId, sugerenciaId), "No se pudo cargar la sugerencia.", []);
}

/**
 * Aprueba una sugerencia: el cliente pasa a tener el tipo. Quien aprueba sale
 * de la sesion (no se manda). La confirmacion de verificacion es una
 * declaracion de quien aprueba.
 */
export async function aprobarSugerenciaAction(
  businessId: string,
  sugerenciaId: string,
  datos: { verificacionConfirmada: boolean; nombreDelCliente?: string | null },
): Promise<Resultado<{ customerId: string; customerCreated: boolean }>> {
  const nombre = datos.nombreDelCliente?.trim();
  return intentar(
    () =>
      approveTypeSuggestion(businessId, sugerenciaId, {
        verificationConfirmed: datos.verificacionConfirmada,
        customerName: nombre ? nombre : null,
      }),
    "No se pudo aprobar la sugerencia.",
  );
}

/** Rechaza una sugerencia: el tipo no cambia. */
export async function rechazarSugerenciaAction(
  businessId: string,
  sugerenciaId: string,
  nota?: string | null,
): Promise<Resultado<null>> {
  const limpia = nota?.trim();
  return intentar(async () => {
    await rejectTypeSuggestion(businessId, sugerenciaId, limpia ? limpia : null);
    return null;
  }, "No se pudo rechazar la sugerencia.");
}

export async function renombrarTipoAction(
  businessId: string,
  tipoId: string,
  nombre: string,
): Promise<Resultado<CustomerType>> {
  return intentar(() => renameCustomerType(businessId, tipoId, nombre), "No se pudo renombrar el tipo.");
}

export async function borrarTipoAction(
  businessId: string,
  tipoId: string,
  quitarDeClientes: boolean,
): Promise<Resultado<{ unassignedCustomers: number }>> {
  return intentar(() => deleteCustomerType(businessId, tipoId, quitarDeClientes), "No se pudo eliminar el tipo.");
}

function archivoDe(formData: FormData): File | string {
  const archivo = formData.get("file");
  if (!(archivo instanceof File) || archivo.size === 0) return "Elige el Excel con los clientes.";
  if (!/\.xlsx?$/i.test(archivo.name)) return "El archivo tiene que ser un Excel (.xlsx).";
  return archivo;
}

/** La revision del Excel, sin guardar nada. */
export async function revisarImportacionAction(
  businessId: string,
  formData: FormData,
): Promise<Resultado<CustomerImportPreview>> {
  const archivo = archivoDe(formData);
  if (typeof archivo === "string") return { ok: false, mensaje: archivo };
  return intentar(() => previewCustomerImport(businessId, archivo), "No se pudo revisar el Excel.", []);
}

/** Guarda las filas nuevas. `createTypes` = "true" si se decidio crear los tipos que faltan. */
export async function importarClientesAction(
  businessId: string,
  formData: FormData,
): Promise<Resultado<CustomerImportResult>> {
  const archivo = archivoDe(formData);
  if (typeof archivo === "string") return { ok: false, mensaje: archivo };
  const crearTipos = formData.get("createTypes") === "true";
  return intentar(() => importCustomers(businessId, archivo, crearTipos), "No se pudo importar el Excel.");
}

/**
 * Los elegidos a una lista de difusion nueva para revisar el envio en
 * Plantillas. No envia nada.
 */
export async function listaParaPlantillaAction(
  businessId: string,
  seleccion: CustomerSelection,
  nombre: string,
  canal: string | null,
): Promise<Resultado<CustomerBroadcastList>> {
  return intentar(
    () => customersToBroadcastList(businessId, seleccion, nombre, canal),
    "No se pudo preparar la lista para la plantilla.",
    ["/plantillas"],
  );
}

export async function registrarDesdeChatsAction(
  businessId: string,
  conversationIds: string[],
): Promise<Resultado<CustomersFromChats>> {
  return intentar(() => customersFromConversations(businessId, conversationIds), "No se pudieron registrar.");
}

/**
 * Pone el agente a los elegidos (ids o "todos los que coinciden" menos los
 * desmarcados), o se lo quita con `agentId` null. El backend vuelve a resolver
 * los clientes con el negocio de la sesion y exige que el agente sea suyo.
 */
export async function asignarAgenteAction(
  businessId: string,
  seleccion: CustomerSelection,
  agentId: string | null,
): Promise<Resultado<CustomerAgentAssignment>> {
  return intentar(() => assignCustomerAgent(businessId, seleccion, agentId), "No se pudo asignar el agente.");
}
