"use server";

import { revalidatePath } from "next/cache";

import { redirect } from "next/navigation";

import {
  BackendError,
  cancelSupportIntervention,
  createSupportRequest,
  createSupportRequestWithEvidence,
  disableSupportWrite,
  enableSupportWrite,
  endSupportSession,
  finalizeSupportReport,
  finishSupportIntervention,
  listBusinessSupportReports,
  listSupportEvidence,
  openSupportReport,
  saveSupportReport,
  scheduleSupport,
  startSupportSession,
} from "@/lib/api";
import type {
  BusinessSupportReport,
  SupportEvidence,
  SupportReport,
  SupportReportInput,
} from "@/types";
import { problemaDeLasEvidencias } from "@/lib/soporte-evidencias";
import {
  enterSupportSession,
  getSupportSession,
  refreshSupportSession,
} from "@/lib/session";
import { finalizarSoporte, salirDelNegocio } from "@/lib/soporte-sesion";

const RUTA = "/ajustes/soporte";

/** Lo mismo que exige SupportRequest en el backend. Se repite para poder decirlo junto al campo. */
const MINIMO = 10;
const MAXIMO = 4000;

export interface SoporteState {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Lo escrito, para devolverlo si algo falla y no hacerle repetirlo. */
  values?: Record<string, string>;
  /** Marca de exito. Cambia en cada envio para que la pantalla lo note. */
  savedAt?: number;
}

/**
 * Manda una solicitud de soporte tecnico.
 *
 * <b>No recibe businessId</b>, ni siquiera como primer argumento atado con
 * bind, que es como lo hacen las demas acciones de Ajustes. No es un descuido:
 * el negocio sale del token en el backend, y pasarlo por aqui abriria el unico
 * camino por el que un valor del navegador podria acabar decidiendo a nombre de
 * quien se pide.
 *
 * La fecha del mantenimiento tampoco se envia: la asigna la plataforma despues.
 */
export async function crearSolicitudSoporteAction(
  _prev: SoporteState,
  formData: FormData,
): Promise<SoporteState> {
  const description = String(formData.get("description") ?? "").trim();
  const values = { description };

  // La misma regla que el dominio, comprobada aqui para que el mensaje salga
  // junto al campo y no como un error del servidor.
  if (!description) {
    return { fieldErrors: { description: "Cuentanos que pasa" }, values };
  }
  if (description.length < MINIMO) {
    return {
      fieldErrors: { description: "Describelo con un poco mas de detalle" },
      values,
    };
  }
  if (description.length > MAXIMO) {
    return {
      fieldErrors: { description: `Maximo ${MAXIMO} caracteres` },
      values,
    };
  }

  /*
    Las imagenes llegan en el mismo formulario.

    Se miran con las mismas reglas que el backend para que el aviso salga junto
    al campo; el backend las vuelve a mirar, y ademas mira sus bytes. Un campo de
    archivo sin nada elegido llega como un archivo vacio y sin nombre: eso es no
    adjuntar nada, y se descarta en vez de contarlo como una imagen mal.
  */
  const imagenes = formData
    .getAll("evidence")
    .filter((v): v is File => v instanceof File && !(v.size === 0 && v.name === ""));
  const problema = problemaDeLasEvidencias(imagenes);
  if (problema) return { fieldErrors: { evidence: problema }, values };

  try {
    // Sin imagenes, la llamada de siempre: el mismo JSON a la misma ruta.
    if (imagenes.length > 0) {
      await createSupportRequestWithEvidence(description, imagenes);
    } else {
      await createSupportRequest(description);
    }
  } catch (e) {
    // El mensaje del backend ya viene escrito para leerse; se muestra tal cual
    // en vez de sustituirlo por uno generico que diria menos.
    if (e instanceof BackendError) return { error: e.message, values };
    return { error: "No se pudo enviar la solicitud. Intenta de nuevo.", values };
  }

  // Sin values: el envio salio bien y el formulario se vacia para la siguiente.
  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

// ----------------------------------------------------- panel de plataforma

const RUTA_PLATAFORMA = "/superadmin/soporte";

/**
 * Vuelve a pedir las imagenes de una solicitud, con enlaces nuevos.
 *
 * Los enlaces caducan a los minutos: quien deja el detalle abierto un rato y
 * luego abre una imagen se encuentra con que ya no carga. Esto no recarga la
 * pantalla entera -el acta a medio escribir sigue ahi-, solo trae la lista otra
 * vez, firmada en el momento.
 *
 * Solo viaja la solicitud. Quien puede verlas lo decide el backend con el token,
 * igual que el detalle: fuera de la plataforma esto contesta 403.
 */
export async function evidenciasDeSoporteAction(
  requestId: string,
): Promise<{ error?: string; evidencias?: SupportEvidence[] }> {
  try {
    return { evidencias: await listSupportEvidence(requestId) };
  } catch (e) {
    return { error: motivo(e, "No se pudieron cargar las imagenes. Intenta de nuevo.") };
  }
}

export interface AgendarState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  savedAt?: number;
}

/**
 * La fecha y la hora llegan por separado del formulario.
 *
 * Se unen aqui y se convierten a ISO con la zona del navegador, que es la de
 * quien agenda: el backend guarda un instante absoluto, asi que la traduccion
 * tiene que pasar en el borde. Mandar "2026-09-05T10:00" sin zona haria que el
 * servidor lo interpretara en la suya y la cita saldria corrida cinco horas.
 * Mismo criterio que la agenda del negocio.
 */
function aInstante(fecha: string, hora: string): string | null {
  if (!fecha || !hora) return null;
  const d = new Date(`${fecha}T${hora}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/**
 * Agenda el mantenimiento de una solicitud.
 *
 * <b>El negocio no viaja.</b> Solo el identificador de la solicitud, que ya lo
 * lleva dentro. El responsable si puede ir: quien agenda no siempre es quien va
 * a entrar, y el backend comprueba que sea una cuenta de plataforma, asi que lo
 * peor que se puede escribir ahi es el nombre de otro companero de soporte.
 */
export async function agendarSoporteAction(
  requestId: string,
  _prev: AgendarState,
  formData: FormData,
): Promise<AgendarState> {
  const values = {
    fecha: String(formData.get("fecha") ?? ""),
    hora: String(formData.get("hora") ?? ""),
    durationMin: String(formData.get("durationMin") ?? "60"),
    description: String(formData.get("description") ?? "").trim(),
    assigneeUserId: String(formData.get("assigneeUserId") ?? ""),
  };

  const fieldErrors: Record<string, string> = {};
  if (!values.fecha) fieldErrors.fecha = "Elige el dia";
  if (!values.hora) fieldErrors.hora = "Elige la hora";
  if (!values.description) fieldErrors.description = "Di que se va a hacer";

  const scheduledAt = aInstante(values.fecha, values.hora);
  if (values.fecha && values.hora && !scheduledAt) {
    fieldErrors.fecha = "Esa fecha no existe";
  }

  const durationMin = Number(values.durationMin);
  if (!Number.isFinite(durationMin) || durationMin <= 0) {
    fieldErrors.durationMin = "La cita tiene que durar algo";
  }

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  try {
    await scheduleSupport(requestId, {
      scheduledAt: scheduledAt as string,
      durationMin,
      description: values.description,
      // Vacio = quien agenda. Se manda ausente y no en blanco: el backend
      // distingue "no dijeron" de "dijeron nada", y solo lo primero tiene
      // sentido.
      assigneeUserId: values.assigneeUserId || undefined,
    });
  } catch (e) {
    // El mensaje del dominio ya viene escrito para leerse -"esa fecha ya paso",
    // "esa solicitud ya tiene una cita en pie"- y se muestra tal cual.
    if (e instanceof BackendError) return { error: e.message, values };
    return { error: "No se pudo agendar. Intenta de nuevo.", values };
  }

  revalidatePath(RUTA_PLATAFORMA);
  revalidatePath(`${RUTA_PLATAFORMA}/${requestId}`);
  return { savedAt: Date.now() };
}

// ------------------------------------------------- entrar y salir del negocio

/**
 * Donde aterriza soporte al entrar.
 *
 * Ajustes y no la bandeja, que es la pantalla de inicio de cualquier otro: la
 * bandeja son las conversaciones con los clientes del negocio y no se abren en
 * una sesion de soporte -el backend las corta-, asi que mandar ahi seria mandar
 * a una puerta cerrada. Ademas es lo que se viene a mirar: la configuracion de
 * la cuenta.
 */
const RUTA_DEL_NEGOCIO = "/ajustes";

export interface EntrarState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
}

/**
 * Entra al panel del negocio con una sesion temporal de soporte.
 *
 * <h3>Esto NO convierte a nadie en el dueno</h3>
 *
 * Lo que cambia es el token de la cookie: pasa a ser uno que sigue diciendo
 * quien es el empleado y que ademas nombra el negocio y la sesion. El usuario
 * guardado conserva su id, su correo y su rol; lo unico que se le anade es el
 * negocio al que entro. El menu de usuario sigue diciendo su nombre y la banda
 * de arriba lo repite, porque nadie deberia poder olvidar donde esta.
 *
 * <b>Solo viaja la solicitud.</b> Ni el negocio ni el usuario: el primero sale
 * de la cita en el servidor y el segundo del token. Es la misma regla que usa
 * `crearSolicitudSoporteAction` en el otro sentido.
 */
export async function entrarComoSoporteAction(
  requestId: string,
  _prev: EntrarState,
  formData: FormData,
): Promise<EntrarState> {
  const reason = String(formData.get("reason") ?? "").trim();
  const values = { reason };

  // La misma regla que el dominio, comprobada aqui para que el mensaje salga
  // junto al campo. Quien manda es el backend: esto solo evita un viaje.
  if (reason.length < 5) {
    return {
      fieldErrors: { reason: "Escribe a que entras: lo va a leer el cliente" },
      values,
    };
  }

  try {
    const abierta = await startSupportSession({ requestId, reason });
    await enterSupportSession(abierta.token, abierta.session);
  } catch (e) {
    // Los mensajes del dominio ya vienen escritos para leerse -"esa solicitud
    // todavia no tiene cita en pie", "ya tienes una sesion abierta en X"- y se
    // muestran tal cual.
    if (e instanceof BackendError) return { error: e.message, values };
    return { error: "No se pudo entrar al negocio. Intenta de nuevo.", values };
  }

  // Fuera del try: redirect() lanza internamente y el catch se lo tragaria.
  redirect(RUTA_DEL_NEGOCIO);
}

/**
 * Continua una atencion que sigue abierta, sin volver a explicarse.
 *
 * <h3>Por que no reutiliza el formulario de entrar</h3>
 *
 * Porque no hay nada que rellenar. El motivo se escribio al empezar la
 * intervencion y sigue guardado en la sesion; pedirlo otra vez en cada vuelta al
 * negocio dejaria varias explicaciones distintas de un mismo mantenimiento en el
 * registro que lee el cliente, y ninguna seria mas verdadera que las otras.
 *
 * Llama al mismo endpoint que entrar y a proposito: quien decide si esto abre o
 * retoma es el backend, comparando la cita. Una accion aparte que decidiera aqui
 * seria una segunda opinion sobre algo que ya esta decidido en un solo sitio.
 */
export async function continuarSoporteAction(
  requestId: string,
): Promise<{ error?: string }> {
  try {
    const abierta = await startSupportSession({ requestId });
    await enterSupportSession(abierta.token, abierta.session);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo volver al negocio. Intenta de nuevo." };
  }

  // Fuera del try: redirect() lanza internamente y el catch se lo tragaria.
  redirect(RUTA_DEL_NEGOCIO);
}

/**
 * Finaliza desde el panel de plataforma una atencion que quedo en pie.
 *
 * <h3>Cuando hace falta</h3>
 *
 * Cuando la sesion quedo colgada -se cerro la pestana, se perdio la conexion- o
 * cuando hay que empezar otra atencion y esta estorba. Aqui no hay cookie de
 * soporte que restaurar: quien pulsa esta mirando el panel de plataforma, y lo
 * unico que hay que hacer es cerrar la fila.
 *
 * Es la misma accion que {@link finalizarSoporteAction} hace desde dentro, y las
 * dos llaman al mismo endpoint: el backend comprueba que la sesion sea de quien
 * la cierra, asi que esto no abre ninguna puerta que no estuviera abierta.
 */
export async function finalizarSoporteDesdePlataformaAction(
  sessionId: string,
): Promise<{ error?: string; savedAt?: number }> {
  try {
    await endSupportSession(sessionId, "La finalizo quien la abrio, desde plataforma");
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo finalizar la sesion. Intenta de nuevo." };
  }

  revalidatePath(RUTA_PLATAFORMA);
  return { savedAt: Date.now() };
}

/**
 * Sale del negocio y vuelve al panel de plataforma, SIN terminar la atencion.
 *
 * <h3>La distincion que arregla el flujo</h3>
 *
 * Esto suelta el contexto y nada mas: la sesion sigue viva, con su reloj y su
 * motivo, y volver a entrar continua donde se dejo. Antes esta misma accion
 * cerraba la sesion, de modo que ir un momento al panel de plataforma terminaba
 * el mantenimiento sin querer y la vuelta abria uno nuevo de cero.
 *
 * Terminar la intervencion es {@link finalizarSoporteAction}, que esta al lado
 * en la banda y lo dice con todas las letras.
 *
 * El trabajo vive en {@link salirDelNegocio}, compartido con la salida por
 * vencimiento: son la misma salida por dos puertas, y duplicarla seria tener dos
 * que algun dia dejan de parecerse. Esta es la puerta del clic y va por POST
 * porque tiene efecto; la otra es una redireccion del servidor.
 */
export async function salirDeSoporteAction() {
  const destino = await salirDelNegocio();

  // Fuera de cualquier try: redirect() lanza internamente.
  redirect(destino);
}

/**
 * Da el mantenimiento por hecho desde el panel de plataforma.
 *
 * <h3>Cuando hace falta, si desde dentro ya se cierra</h3>
 *
 * Cuando nadie lo cerro desde dentro: a la sesion se le acabo el tiempo y la
 * cita se quedo en curso. Expirar retira el acceso y no dice nada sobre el
 * trabajo, asi que alguien tiene que poder darlo por hecho despues; sin esto,
 * esa cita no tenia salida.
 */
export async function finalizarIntervencionAction(
  appointmentId: string,
): Promise<{ error?: string; savedAt?: number }> {
  try {
    await finishSupportIntervention(appointmentId);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo finalizar el mantenimiento. Intenta de nuevo." };
  }

  revalidatePath(RUTA_PLATAFORMA, "layout");
  return { savedAt: Date.now() };
}

/**
 * Cancela el mantenimiento. La solicitud vuelve a la cola.
 *
 * No es finalizar: aquello dice que el trabajo se hizo y esto dice que no se va
 * a hacer. Si hay alguien dentro, el backend lo saca antes de cancelar —una cita
 * cancelada no puede dejar a nadie dentro de la cuenta del cliente—.
 */
export async function cancelarIntervencionAction(
  appointmentId: string,
  motivo?: string,
): Promise<{ error?: string; savedAt?: number }> {
  try {
    await cancelSupportIntervention(appointmentId, motivo);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo cancelar el mantenimiento. Intenta de nuevo." };
  }

  revalidatePath(RUTA_PLATAFORMA, "layout");
  return { savedAt: Date.now() };
}

/**
 * Habilita la escritura durante la sesion en curso.
 *
 * <h3>Lo que NO decide esta funcion</h3>
 *
 * Ni cuanto dura el permiso ni sobre que negocio: la sesion sale de la cookie y
 * la duracion la pone el backend, recortada contra el final de la atencion. Lo
 * unico que viaja es "hazlo".
 *
 * Despues actualiza la copia que lleva la cookie para que la banda diga lo mismo
 * que el backend en la siguiente pantalla. Sin eso, seguiria pintando "solo
 * lectura" hasta la proxima entrada.
 */
export async function habilitarEscrituraAction(): Promise<{ error?: string }> {
  return await cambiarEscritura(true);
}

/** Vuelve a solo lectura. La atencion y el permiso de chats siguen igual. */
export async function deshabilitarEscrituraAction(): Promise<{ error?: string }> {
  return await cambiarEscritura(false);
}

/**
 * Las dos anteriores, que solo se diferencian en a que endpoint llaman.
 *
 * Comparten el camino entero -leer la sesion, llamar, refrescar la cookie,
 * revalidar- porque el dia que ese camino gane un paso tiene que ganarlo en los
 * dos: un encendido y un apagado que se parecen a medias son dos estados que
 * algun dia dejan de cuadrar.
 */
async function cambiarEscritura(encender: boolean): Promise<{ error?: string }> {
  const sesion = await getSupportSession();
  if (!sesion) return { error: "No estas dentro de una sesion de soporte." };

  try {
    const actualizada = encender
      ? await enableSupportWrite(sesion.id)
      : await disableSupportWrite(sesion.id);
    await refreshSupportSession(actualizada);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo cambiar el modo de la sesion. Intenta de nuevo." };
  }

  // La banda vive en el layout, asi que hay que revalidar la ruta actual entera
  // para que se vuelva a pintar con la cookie nueva.
  revalidatePath("/", "layout");
  return {};
}

/**
 * Termina la atencion desde dentro del negocio.
 *
 * Cierra la sesion en el backend -queda escrito en el registro del cliente que
 * ya no estamos dentro- y devuelve al panel de plataforma. Es lo que antes hacia
 * el boton de salir sin decirlo.
 */
export async function finalizarSoporteAction() {
  const destino = await finalizarSoporte();

  redirect(destino);
}

// --------------------------------------------- el reporte de mantenimiento

/** El resultado de escribir en el acta, para la pantalla que la edita. */
export interface ReporteState {
  error?: string;
  /** El acta como quedo. La pantalla se repinta con esto, no con lo que tecleo. */
  reporte?: SupportReport;
  /** Marca de exito. Cambia en cada envio para que la pantalla lo note. */
  savedAt?: number;
}

/**
 * Guarda el borrador del acta.
 *
 * <b>Se manda entero</b> y no campo a campo: el backend lo reescribe de una vez
 * porque es un formulario, no seis ajustes. Guardar a medias es el caso normal y
 * aqui no se valida nada: lo obligatorio se pide al entregar, que es cuando el
 * texto deja de ser una nota.
 */
export async function guardarReporteAction(
  reportId: string,
  _prev: ReporteState,
  formData: FormData,
): Promise<ReporteState> {
  try {
    const reporte = await saveSupportReport(reportId, delFormulario(formData));
    revalidatePath(`/superadmin/soporte/${reporte.requestId}`);
    return { reporte, savedAt: Date.now() };
  } catch (e) {
    return { error: motivo(e, "No se pudo guardar el reporte. Intenta de nuevo.") };
  }
}

/**
 * Cierra el acta y se la entrega al cliente.
 *
 * Accion aparte de guardar, y no una casilla suya: deja el documento inmutable y
 * manda un correo. Lo que se guarda es lo que haya en el formulario en ese
 * momento -por eso se guarda antes de entregar-, para que nadie entregue una
 * version anterior a lo que esta viendo en pantalla.
 */
export async function entregarReporteAction(
  reportId: string,
  _prev: ReporteState,
  formData: FormData,
): Promise<ReporteState> {
  try {
    await saveSupportReport(reportId, delFormulario(formData));
    const reporte = await finalizeSupportReport(reportId);
    revalidatePath(`/superadmin/soporte/${reporte.requestId}`);
    return { reporte, savedAt: Date.now() };
  } catch (e) {
    return { error: motivo(e, "No se pudo entregar el reporte. Intenta de nuevo.") };
  }
}

/**
 * Abre el acta de un mantenimiento que no la tenia.
 *
 * Pasa con la cita que se cerro porque a la sesion se le acabo el tiempo: alli
 * el cierre no llego a abrir el borrador. Es idempotente, asi que pulsarlo dos
 * veces devuelve el mismo.
 */
export async function abrirReporteAction(
  appointmentId: string,
): Promise<ReporteState> {
  try {
    const reporte = await openSupportReport(appointmentId);
    revalidatePath(`/superadmin/soporte/${reporte.requestId}`);
    return { reporte };
  } catch (e) {
    return { error: motivo(e, "No se pudo abrir el reporte. Intenta de nuevo.") };
  }
}

/**
 * Las actas que el negocio puede leer de una solicitud suya.
 *
 * Se piden al pulsar y no al cargar la pantalla: el historial puede traer
 * cincuenta solicitudes y pedir el acta de cada una seria cincuenta consultas
 * para una pantalla en la que casi nadie abre ninguna.
 */
export async function reportesDelNegocioAction(
  requestId: string,
): Promise<{ error?: string; reportes?: BusinessSupportReport[] }> {
  try {
    return { reportes: await listBusinessSupportReports(requestId) };
  } catch (e) {
    return { error: motivo(e, "No se pudo cargar el reporte. Intenta de nuevo.") };
  }
}

/** Los seis campos del acta, tal como los manda el formulario. */
function delFormulario(formData: FormData): SupportReportInput {
  return {
    diagnosis: texto(formData, "diagnosis"),
    work: texto(formData, "work"),
    outcome: (texto(formData, "outcome") as SupportReportInput["outcome"]) ?? null,
    notes: texto(formData, "notes"),
    recommendations: texto(formData, "recommendations"),
    pending: texto(formData, "pending"),
  };
}

/** Un campo en blanco es un campo sin rellenar, igual que en el backend. */
function texto(formData: FormData, campo: string): string | null {
  const valor = String(formData.get(campo) ?? "").trim();
  return valor === "" ? null : valor;
}

/**
 * El mensaje del backend cuando lo hay.
 *
 * Los de este flujo estan escritos para leerse -"Cuenta que encontraste antes de
 * cerrar el reporte"- y sustituirlos por uno generico seria esconder justo la
 * frase que dice que falta.
 */
function motivo(e: unknown, porDefecto: string): string {
  return e instanceof BackendError ? e.message : porDefecto;
}
