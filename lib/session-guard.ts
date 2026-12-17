import "server-only";

import { redirect } from "next/navigation";

import { BackendError } from "@/lib/api";
import { getSupportSession } from "@/lib/session";

/**
 * Ejecuta una consulta al backend y cierra sesion solo si el token ya no vale.
 *
 * El JWT vive 12 horas y sigue firmando bien aunque lo que dice haya dejado de
 * ser cierto: el negocio se borro, o la cuenta se desactivo. El backend
 * responde **401** en esos casos (comprueba la cuenta en cada peticion) y aqui
 * se convierte en cerrar sesion. Sin esto, cada pagina revienta y el usuario
 * queda atrapado sin entender por que.
 *
 * <b>Un 404 no es sesion caducada.</b> Antes se trataba igual que el 401, y un
 * endpoint que faltaba, un id malo o un recurso borrado echaba a la persona a
 * login "de la nada". El 404 se deja subir: la pagina decide si mostrar vacio
 * o un error; no se borra la cookie.
 *
 * La cookie no se borra aqui: Next.js solo permite modificarlas desde una
 * Server Action o un Route Handler, asi que se redirige a /logout, que si puede.
 */
export async function withValidSession<T>(query: () => Promise<T>): Promise<T> {
  try {
    return await query();
  } catch (e) {
    if (e instanceof BackendError && e.status === 401) {
      /*
        Dentro de una sesion de soporte, un 401 casi siempre significa que se
        acabo el tiempo, no que la persona haya dejado de tener cuenta.

        Mandarla a /logout la echaria del producto entero y le costaria volver a
        escribir la contrasena por haberse quedado mirando la pantalla de un
        cliente. Se sale del negocio y se recupera la sesion de plataforma, que
        es lo que de verdad ocurrio.
      */
      if (await getSupportSession()) redirect("/soporte/salir?motivo=expirada");
      redirect("/logout?motivo=expirada");
    }
    throw e;
  }
}
