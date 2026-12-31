"use server";

import { revalidatePath } from "next/cache";

import {
  anotarSaldoDeCuentaDeIa,
  BackendError,
  assignBusinessPlan,
  disconnectChannelAsPlatform,
  setBusinessModules,
  setCustomerTypeClassification,
  setDispatchRouting,
  setBusinessStatus,
  setPlatformAssistantTools,
  recargarIa,
  setCupoIaDelPlan,
} from "@/lib/api";
import { PRODUCT_MODULES, seControlaAparte } from "@/lib/modulos";
import type {
  BusinessProfile,
  BusinessStatus,
  CustomerTypeClassificationStatus,
  PlatformAssistantTool,
  ProductModule,
} from "@/types";

/**
 * Lo que la ficha de un negocio puede cambiar desde el panel de plataforma.
 *
 * Son cinco cosas y nada mas: los modulos que tiene contratados, que
 * herramientas puede llegar a tener su asistente, el plan que tiene asignado,
 * si tiene el servicio cortado, y desconectar un canal cuando el cliente no
 * puede hacerlo solo. Aqui no hay nada del contenido del negocio -prompt,
 * conocimiento, catalogo, ajustes de operacion- y no es que falte: cambiarle a
 * un cliente lo que escribio, desde un panel que el no ve, es una modificacion
 * que no pidio.
 *
 * Las herramientas del asistente son de la primera familia y no de la segunda:
 * se decide si se le venden, no que dice el asistente ni a quien responde. De
 * las vendidas, el dueno sigue eligiendo las que quiere desde sus Ajustes.
 *
 * <b>Ninguna comprueba permisos aqui.</b> El backend responde 403 a
 * quien no sea SUPER_ADMIN, y esa es la reja de verdad: una comprobacion en
 * este archivo solo evitaria una peticion, no protegeria nada.
 */

/** Las cuatro que existen. Se valida contra ellas antes de salir a la red. */
/**
 * Los modulos que existen, tomados del catalogo.
 *
 * Escrita a mano se quedo en cuatro, y Campanas -que ya existia, con su
 * pantalla y su guardia en el backend- no se podia encender desde la ficha: la
 * comprobacion de abajo lo rechazaba antes de salir. Derivarla del catalogo
 * hace que anadir un modulo alli baste, que es donde ya se anade su nombre y su
 * descripcion.
 */
const MODULOS: ProductModule[] = PRODUCT_MODULES.map((m) => m.id);

export interface FichaState {
  error?: string;
  savedAt?: number;
}

/**
 * Deja el negocio con exactamente estos modulos encendidos.
 *
 * Apagar un modulo le quita esas pantallas a TODO el equipo del negocio y, desde
 * el guardia del backend, tambien cierra sus endpoints. Por eso la pantalla lo
 * guarda con un boton explicito y no al marcar cada casilla.
 *
 * <h3>Nunca contesta "guardado" si no quedo lo que se pidio</h3>
 *
 * Antes, lo que no estaba en {@link MODULOS} se quitaba en silencio y se
 * guardaba el resto. Al encender Campanas en MvL se mandaba la lista de
 * siempre, el backend respondia 200 sin cambiar nada y la pantalla no decia ni
 * guardado ni error: el boton parecia no hacer nada.
 *
 * Son dos comprobaciones, y ninguna cambia que modulos se pueden guardar:
 *
 * - Lo que esta accion no sabe mandar se rechaza ANTES de salir a la red, con
 *   su nombre, y no se envia nada. Mandar el resto dejaria al negocio con una
 *   combinacion distinta de la que soporte tiene delante.
 * - Despues de guardar, la ficha que devuelve el backend se compara con lo
 *   enviado. Un 200 con otros modulos tampoco es un guardado.
 */
export async function setModulesAction(
  businessId: string,
  modules: string[],
): Promise<FichaState> {
  const fuera = modules.filter((m) => !MODULOS.includes(m as ProductModule));
  if (fuera.length > 0) {
    return {
      error: `No se envio ningun cambio: esta pantalla todavia no puede guardar ${nombresDeModulos(fuera)}. Los modulos del negocio siguen como estaban.`,
    };
  }

  const limpios = MODULOS.filter((m) => modules.includes(m));

  let guardado: BusinessProfile;
  try {
    guardado = await setBusinessModules(businessId, limpios);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    // Aqui no hay mensaje del backend que ensenar: la causa solo queda en el
    // log del servidor de Next, y sin esta linea no quedaba en ningun sitio.
    console.error(`Fallo guardando los modulos del negocio ${businessId}:`, e);
    return {
      error: "Error inesperado al guardar. Intenta de nuevo; si se repite, el detalle quedo en el log del servidor.",
    };
  }

  revalidatePath(`/negocios/${businessId}`);

  // Sin la lista en la respuesta no hay con que comparar, y eso no es un fallo
  // del guardado: se da por bueno, como siempre.
  // Los que tienen interruptor propio (la clasificacion inteligente) los
  // conserva el backend como estaban: no cuentan al comparar.
  const sinAparte = (lista: readonly ProductModule[]) => lista.filter((m) => !seControlaAparte(m));
  const pedidos = sinAparte(limpios);
  const quedaron = guardado?.modules ? sinAparte(guardado.modules) : null;
  if (quedaron && !(quedaron.length === pedidos.length && pedidos.every((m) => quedaron.includes(m)))) {
    return {
      error: "El servidor respondio sin error, pero los modulos no quedaron como se pidieron. Recarga la pagina para ver cuales quedaron encendidos.",
    };
  }

  return { savedAt: Date.now() };
}

export type ClasificacionState =
  | { ok: true; estado: CustomerTypeClassificationStatus }
  | { ok: false; error: string };

/**
 * Enciende o apaga la clasificacion inteligente de clientes de un negocio
 * (V285). Solo la plataforma: el backend lo vuelve a exigir (SUPER_ADMIN, sin
 * sesion de soporte ni llave de API). Lo que vuelve es el estado que quedo, no
 * el que se pidio.
 */
export async function cambiarClasificacionInteligenteAction(
  businessId: string,
  habilitar: boolean,
): Promise<ClasificacionState> {
  try {
    const estado = await setCustomerTypeClassification(businessId, habilitar);
    revalidatePath(`/negocios/${businessId}`);
    return { ok: true, estado };
  } catch (e) {
    if (e instanceof BackendError) return { ok: false, error: e.message };
    console.error(`Fallo cambiando la clasificacion inteligente del negocio ${businessId}:`, e);
    return { ok: false, error: "Error inesperado. Intenta de nuevo; si se repite, el detalle quedo en el log del servidor." };
  }
}

export type DespachoState =
  | { ok: true; estado: import("@/lib/admin/reglas-de-despacho").DispatchStatus }
  | { ok: false; error: string };

/**
 * Autoriza o revoca la asignacion y despacho por destino de un negocio (V305). Solo la plataforma: el backend lo
 * vuelve a exigir. Autorizar deja configurar y simular; NO enciende el comportamiento real ni borra reglas.
 */
export async function cambiarDespachoPorDestinoAction(businessId: string, autorizar: boolean): Promise<DespachoState> {
  try {
    const estado = await setDispatchRouting(businessId, autorizar);
    revalidatePath(`/negocios/${businessId}`);
    return { ok: true, estado };
  } catch (e) {
    if (e instanceof BackendError) return { ok: false, error: e.message };
    console.error(`Fallo cambiando la asignacion por destino del negocio ${businessId}:`, e);
    return { ok: false, error: "Error inesperado. Intenta de nuevo; si se repite, el detalle quedo en el log del servidor." };
  }
}

/** "el modulo Campanas (CAMPAIGNS)": el nombre que ve soporte y el que busca quien lo depura. */
function nombresDeModulos(ids: string[]): string {
  const nombres = ids.map((id) => {
    const label = PRODUCT_MODULES.find((m) => m.id === id)?.label;
    return label ? `${label} (${id})` : id;
  });
  return nombres.length === 1 ? `el modulo ${nombres[0]}` : `los modulos ${nombres.join(", ")}`;
}

export interface HerramientasState {
  error?: string;
  savedAt?: number;
  /** Como quedaron, para que la ficha pinte lo guardado y no lo que pidio. */
  herramientas?: PlatformAssistantTool[];
}

/**
 * Deja al negocio con exactamente estas herramientas permitidas.
 *
 * Es la mitad de arriba de la misma jerarquia que {@link setModulesAction}: la
 * plataforma decide el maximo y el negocio elige dentro desde sus Ajustes.
 * Retirar una se la quita al asistente de verdad -no se le llega a nombrar al
 * modelo- aunque el dueno la tuviera encendida, y por eso la pantalla lo
 * guarda con un boton explicito y no al marcar cada casilla.
 *
 * <h3>Aqui NO hay una lista de herramientas validas</h3>
 *
 * Y es la diferencia con los modulos, que si se validan contra el catalogo
 * antes de salir a la red. Los modulos son siete y estan escritos en
 * {@link PRODUCT_MODULES}; las herramientas se dan de alta escribiendo una
 * clase en el backend, asi que cualquier lista escrita aqui se quedaria vieja
 * el dia que alguien escriba una. Quien valida es el backend, contra el
 * catalogo de ESE negocio: una clave que no exista o que no aplique ahi
 * rechaza la peticion entera con un 400 y no guarda nada, y ese mensaje se
 * ensena tal cual.
 *
 * Las claves que se mandan salen de la lista que el propio backend devolvio,
 * asi que la pantalla no inventa ninguna.
 */
export async function setAssistantToolsAction(
  businessId: string,
  tools: string[],
): Promise<HerramientasState> {
  let quedaron: PlatformAssistantTool[];
  try {
    quedaron = await setPlatformAssistantTools(businessId, tools);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    // Aqui no hay mensaje del backend que ensenar: la causa solo queda en el
    // log del servidor de Next, y sin esta linea no quedaria en ningun sitio.
    console.error(`Fallo guardando las herramientas del negocio ${businessId}:`, e);
    return {
      error:
        "Error inesperado al guardar. Intenta de nuevo; si se repite, el detalle quedo en el log del servidor.",
    };
  }

  revalidatePath(`/negocios/${businessId}`);

  // Un 200 con otras herramientas tampoco es un guardado. Mismo criterio que
  // en modulos: el boton no puede decir "guardado" sobre algo que no quedo.
  const permitidas = quedaron.filter((h) => h.allowed).map((h) => h.key);
  if (
    permitidas.length !== tools.length ||
    !tools.every((k) => permitidas.includes(k))
  ) {
    return {
      error:
        "El servidor respondio sin error, pero las herramientas no quedaron como se pidieron. Recarga la pagina para ver cuales quedaron permitidas.",
      herramientas: quedaron,
    };
  }

  return { savedAt: Date.now(), herramientas: quedaron };
}

/**
 * Deja al negocio con este plan.
 *
 * <b>Solo planes activos.</b> La pantalla ya ofrece unicamente esos, pero la
 * reja es el backend: responde 409 con uno retirado, y su mensaje nombra el
 * plan, asi que se muestra tal cual.
 *
 * No hay forma de dejar a un negocio SIN plan desde aqui, y es deliberado:
 * quitarle el plan a un cliente es otra operacion y no puede ocurrir por enviar
 * el formulario con el campo vacio.
 */
export async function assignPlanAction(
  businessId: string,
  planId: string,
): Promise<FichaState> {
  if (!planId) return { error: "Elige un plan." };

  try {
    await assignBusinessPlan(businessId, planId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo cambiar el plan. Intenta de nuevo." };
  }

  revalidatePath(`/negocios/${businessId}`);
  return { savedAt: Date.now() };
}

/**
 * Deja al negocio suspendido, o activo otra vez.
 *
 * <b>Es la accion mas grave de esta ficha</b>: un negocio suspendido deja de
 * enviar y de recibir, asi que la pantalla la confirma en un dialogo antes de
 * llegar aqui. Lo que no ocurre es igual de importante y por eso se puede
 * deshacer: no se borra ni una conversacion, ni un canal, ni el plan, ni una
 * cuenta del equipo.
 *
 * El estado se acota a los dos que la pantalla ofrece antes de salir a la red.
 * No es la defensa -esa es la del backend, que valida contra el enum y rechaza
 * PENDING con un 400- sino no gastar un viaje en algo que ya se sabe que va a
 * fallar, igual que en {@link setModulesAction}.
 *
 * El 400 se muestra tal cual: es el mensaje con el que el dominio explica que
 * un negocio sin bandeja conectada no se puede reactivar, y reescribirlo aqui
 * seria contar peor lo que hay que arreglar.
 */
export async function setStatusAction(
  businessId: string,
  status: BusinessStatus,
): Promise<FichaState> {
  if (status !== "ACTIVE" && status !== "SUSPENDED") {
    return { error: "Un negocio solo se puede suspender o reactivar." };
  }

  try {
    await setBusinessStatus(businessId, status);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo cambiar el estado del negocio. Intenta de nuevo." };
  }

  revalidatePath(`/negocios/${businessId}`);
  return { savedAt: Date.now() };
}

/**
 * Desconecta un canal del negocio desde la ficha de soporte.
 *
 * <b>No hay una segunda logica de desconexion.</b> Llama al mismo endpoint que
 * usa el dueno desde sus Ajustes -{@code DELETE .../channels/:id}-, que marca
 * la fila en vez de borrarla, conserva las conversaciones que entraron por ahi
 * y deja el evento CHANNEL_DISCONNECTED en la bitacora del negocio, firmado
 * como soporte de la plataforma.
 *
 * Existe aparte de `disconnectChannelAction` por una sola razon, y es el
 * cache: aquella revalida las tres pantallas de cuentas del dueno, y esta la
 * ficha. Refrescar rutas que el super admin no esta mirando -y que ademas son
 * de OTRO negocio, el suyo- no serviria de nada.
 */
export async function disconnectChannelFromProfileAction(
  businessId: string,
  channelId: string,
): Promise<FichaState> {
  try {
    await disconnectChannelAsPlatform(businessId, channelId);
  } catch (e) {
    if (e instanceof BackendError) {
      // 404: alguien ya lo desconecto, o la ficha estaba abierta desde antes.
      // No es un fallo del sistema y decirlo asi evita el reintento inutil.
      if (e.status === 404) {
        return { error: "Ese canal ya no esta conectado. Recarga la ficha." };
      }
      return { error: e.message };
    }
    return { error: "No se pudo desconectar el canal." };
  }

  revalidatePath(`/negocios/${businessId}`);
  return { savedAt: Date.now() };
}

/**
 * Suma saldo de IA a un negocio. No cobra: es el registro de que se le dio;
 * el cobro, si lo hay, va por fuera.
 */
export async function recargarIaAction(
  businessId: string,
  usd: number,
  nota: string,
): Promise<FichaState> {
  if (!Number.isFinite(usd) || usd <= 0) return { error: "Escribe cuantos dolares recargar." };

  try {
    await recargarIa(businessId, usd, nota.trim() || null);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo recargar. Intenta de nuevo." };
  }

  revalidatePath(`/negocios/${businessId}`);
  return { savedAt: Date.now() };
}

/** Fija el cupo mensual de IA de un plan. Sin numero, el plan queda sin tope. */
export async function setCupoIaAction(planId: string, usd: number | null): Promise<FichaState> {
  if (usd !== null && (!Number.isFinite(usd) || usd < 0)) {
    return { error: "El cupo tiene que ser un numero de dolares, cero o mas." };
  }

  try {
    await setCupoIaDelPlan(planId, usd);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar el cupo. Intenta de nuevo." };
  }

  revalidatePath(`/superadmin/planes/${planId}`);
  return { savedAt: Date.now() };
}

/**
 * Anota el saldo que una cuenta de OpenAI tiene ahora y el minimo para avisar.
 * Desde este momento se le resta lo que se vaya midiendo.
 */
export async function anotarSaldoDeIaAction(
  cuenta: string,
  saldoUsd: number,
  minimoUsd: number,
): Promise<FichaState> {
  if (!Number.isFinite(saldoUsd) || saldoUsd < 0 || !Number.isFinite(minimoUsd) || minimoUsd < 0) {
    return { error: "El saldo y el minimo tienen que ser numeros de dolares, cero o mas." };
  }

  try {
    await anotarSaldoDeCuentaDeIa(cuenta, saldoUsd, minimoUsd);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo anotar el saldo. Intenta de nuevo." };
  }

  revalidatePath("/superadmin/ia");
  return { savedAt: Date.now() };
}
