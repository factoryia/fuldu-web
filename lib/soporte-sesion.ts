import "server-only";

import { BackendError, endSupportSession } from "@/lib/api";
import { getSupportSession, destroySession, leaveSupportSession } from "@/lib/session";

/** A donde vuelve quien sale de un negocio. */
export const RUTA_DE_PLATAFORMA = "/superadmin/soporte";

/** Y a donde va si al salir no queda sesion de plataforma que recuperar. */
export const RUTA_DE_ENTRADA = "/login?sesion=expirada";

/**
 * Sale del contexto del negocio SIN terminar la atencion.
 *
 * <h3>Salir no es finalizar, y confundirlos costo caro</h3>
 *
 * Esto solo suelta el contexto: devuelve la cookie a la sesion de plataforma y
 * deja de mirar el panel del cliente. <b>La sesion de soporte sigue viva en el
 * backend</b>, con su reloj y su motivo, porque el mantenimiento sigue vivo:
 * volver a entrar continua la misma atencion.
 *
 * Antes esta funcion llamaba a `endSupportSession`, y por eso cada vuelta al
 * negocio abria una sesion nueva —reloj a cero, motivo otra vez— y el registro
 * del cliente contaba seis visitas donde hubo una. Terminar la intervencion es
 * {@link finalizarSoporte}, y lo dispara un boton que lo dice.
 *
 * <h3>Por que vive aqui y no en la accion del boton</h3>
 *
 * Porque se sale por dos caminos y tienen que hacer lo mismo: el boton de la
 * banda -una server action, un POST del usuario- y el vencimiento -una
 * redireccion del servidor cuando el backend rechaza el token-. Con la logica
 * duplicada, el dia que se anada un paso se anadiria en uno de los dos.
 *
 * Son dos entradas y no una porque el mecanismo obliga: salir tiene efecto, y
 * un GET con efecto lo dispara cualquier prefetch. El boton va por POST; la
 * redireccion no la provoca un enlace, la provoca el servidor.
 */
export async function salirDelNegocio(): Promise<string> {
  const sesion = await getSupportSession();
  if (!sesion) return RUTA_DE_PLATAFORMA;

  return await volverAPlataforma();
}

/**
 * Termina la atencion: cierra la sesion en el backend y sale del negocio.
 *
 * <h3>El orden importa</h3>
 *
 * Primero el backend, despues la cookie. Al reves, borrar la cookie dejaria la
 * fila abierta con un token todavia firmado, y el rastro que lee el cliente
 * diria que seguimos dentro. Es el mismo criterio que {@code cerrarSesionAction}
 * con el logout normal.
 *
 * Que el backend no conteste no puede dejar a nadie atrapado dentro del negocio
 * de un cliente: la cookie se limpia igual y la sesion caduca sola.
 */
export async function finalizarSoporte(): Promise<string> {
  const sesion = await getSupportSession();
  if (!sesion) return RUTA_DE_PLATAFORMA;

  try {
    await endSupportSession(sesion.id, "La cerro quien entro");
  } catch (e) {
    // 401 es el caso normal cuando el token ya vencio: no hay nada que cerrar y
    // el barrido hara lo suyo. Ningun fallo puede impedir la salida.
    if (!(e instanceof BackendError)) {
      /* nada que anadir: se sale igual */
    }
  }

  return await volverAPlataforma();
}

/**
 * Devuelve la cookie al contexto de plataforma, o la tira entera.
 *
 * Si no hay sesion de plataforma que recuperar, se cierra todo. Es el unico
 * final aceptable de ese caso: dejar la cookie como estaba produciria el estado
 * hibrido que no puede existir -un usuario de plataforma con el businessId de un
 * cliente pegado y sin sesion de soporte que lo justifique, es decir, contexto
 * de negocio sin nada que lo ampare-. Volver a entrar cuesta un login; lo otro
 * cuesta no saber quien esta donde.
 */
async function volverAPlataforma(): Promise<string> {
  if (!(await leaveSupportSession())) {
    await destroySession();
    return RUTA_DE_ENTRADA;
  }

  return RUTA_DE_PLATAFORMA;
}
