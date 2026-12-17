import "server-only";

import { cookies } from "next/headers";
import type { Session, SupportSession } from "@/types";

const COOKIE = "omnichannel_session";

/**
 * Lo que guarda la cookie.
 *
 * <h3>Es UNA cookie y un solo sistema de sesion</h3>
 *
 * La sesion de soporte no trae un segundo mecanismo: reutiliza este. Lo que
 * cambia dentro de una es `token` —el de soporte, que caduca con ella— y que
 * aparecen dos campos mas:
 *
 * - `support`: con que contexto se entro, para que la banda de arriba pueda
 *   pintarlo sin volver a preguntarle al backend en cada pagina.
 * - `platform`: la sesion de plataforma con la que se entro, guardada para
 *   devolverla al salir. Sin ella, salir de un negocio obligaria a volver a
 *   iniciar sesion, que es un castigo por hacer lo correcto.
 *
 * <b>`user` sigue siendo el empleado</b> —su id, su correo, su nombre y su rol—
 * y lo unico que se le pone es el `businessId` del negocio al que entro. Es lo
 * que hace que las pantallas del panel funcionen sin cambiarlas y, a la vez, que
 * el menu de usuario siga diciendo quien es de verdad.
 */
interface StoredSession {
  token: string;
  user: Session;
  support?: SupportSession;
  platform?: { token: string; user: Session };
}

/**
 * La sesion vive en una cookie httpOnly: el JavaScript del navegador no puede
 * leerla, asi que un XSS no puede robar el token. El unico que la lee es el
 * servidor de Next, que hace de intermediario con el backend Java.
 */
export async function createSession(token: string, user: Session) {
  await escribir({ token, user });
}

/**
 * Cambia al contexto de un negocio como soporte, guardando a donde volver.
 *
 * La cookie mantiene su duracion de doce horas y no se acorta a la de la sesion:
 * el token de soporte caduca cuando termina el mantenimiento agendado, y el
 * backend lo comprueba en cada peticion. Acortar la cookie ademas tiraria la
 * sesion de plataforma que viaja dentro, y saldria del negocio a la pantalla de
 * entrar.
 */
export async function enterSupportSession(token: string, support: SupportSession) {
  const actual = await getSession();
  if (!actual) throw new Error("No hay sesion que convertir en sesion de soporte");

  await escribir({
    token,
    user: { ...actual.user, businessId: support.businessId },
    support,
    // Si ya se venia de otra sesion de soporte, se conserva la de plataforma
    // original: encadenar dos negocios no puede perder el camino de vuelta.
    platform: actual.platform ?? { token: actual.token, user: actual.user },
  });
}

/**
 * Vuelve al panel de plataforma. Devuelve false si no habia a donde volver.
 *
 * <b>No toca la cookie cuando devuelve false</b>, y eso es a proposito: quien
 * llama tiene que decidir, y la unica decision correcta es cerrar la sesion
 * entera. Escribir aqui una cookie a medias -sin `support` pero con el
 * `businessId` del cliente todavia en `user`- dejaria a un usuario de
 * plataforma con contexto de negocio y nada que lo justifique, que es
 * exactamente el estado que no puede existir. Ver `salirDelNegocio`.
 */
export async function leaveSupportSession(): Promise<boolean> {
  const actual = await getSession();
  if (!actual?.platform) return false;

  await escribir({ token: actual.platform.token, user: actual.platform.user });
  return true;
}

async function escribir(sesion: StoredSession) {
  const store = await cookies();
  store.set(COOKIE, JSON.stringify(sesion), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Doce horas, igual que la expiracion del JWT del backend (app.jwt.expiration).
    maxAge: 60 * 60 * 12,
  });
}

export async function getSession(): Promise<StoredSession | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    // Cookie corrupta o de un formato anterior: se trata como sesion ausente.
    return null;
  }
}

export async function getUser(): Promise<Session | null> {
  return (await getSession())?.user ?? null;
}

/**
 * La sesion de soporte en curso, si la hay.
 *
 * <b>Es para pintar, no para decidir.</b> Lo que se guarda aqui es una copia de
 * lo que dijo el backend al abrirla, y una copia puede quedarse vieja: la sesion
 * puede haber vencido o haberse cerrado desde otro navegador. Quien decide si
 * una peticion entra es el backend, que la comprueba contra la base en cada una.
 */
/**
 * Actualiza la copia de la sesion de soporte que lleva la cookie.
 *
 * <h3>Para que exista</h3>
 *
 * La banda pinta desde la cookie para no preguntarle al backend en cada
 * pantalla. Cuando algo de la sesion cambia sin que se vuelva a entrar -habilitar
 * la escritura, apagarla- esa copia se queda contando lo de antes, y la banda
 * diria "solo lectura" mientras el backend deja escribir, o al reves. Esto la
 * pone al dia con lo que acaba de contestar el backend.
 *
 * <b>Solo toca `support`.</b> El token, el usuario y la sesion de plataforma se
 * quedan como estaban: lo que cambio es el nivel de acceso, no quien eres.
 *
 * No hace nada si no hay sesion de soporte: sin ella no hay copia que refrescar,
 * y escribir una seria inventarse un contexto de negocio.
 */
export async function refreshSupportSession(support: SupportSession) {
  const actual = await getSession();
  if (!actual?.support) return;

  await escribir({ ...actual, support });
}

export async function getSupportSession(): Promise<SupportSession | null> {
  return (await getSession())?.support ?? null;
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export const SESSION_COOKIE = COOKIE;
