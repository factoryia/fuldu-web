"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { BackendError, completeSecondFactor, login, logout } from "@/lib/api";
import { createSession, destroySession, getSession } from "@/lib/session";
import type { Session } from "@/types";

export interface LoginState {
  error?: string;
  /** Se conserva para no obligar a reescribir el email tras un fallo. */
  email?: string;
  /**
   * La contrasena estaba bien y falta el codigo del telefono. Mientras este
   * puesto, el formulario ensena el segundo paso y no el primero.
   */
  challengeId?: string;
  /** Para saludar por su nombre mientras se pide el codigo. */
  nombre?: string;
}

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  // Segundo paso: viene el reto y el codigo, no el correo ni la contrasena.
  const challengeId = String(formData.get("challengeId") ?? "").trim();
  if (challengeId) return segundoPaso(challengeId, formData);

  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Escribe tu correo y contrasena.", email };
  }

  let user: Session;
  try {
    const { token, challengeId: reto, ...rest } = await login(email, password);
    // La contrasena esta bien pero la cuenta pide el codigo del telefono:
    // no hay sesion todavia, y no se toca la cookie.
    if (!token || reto) {
      return { challengeId: reto ?? undefined, nombre: rest.name, email };
    }
    user = rest;
    await createSession(token, user);
  } catch (e) {
    if (e instanceof BackendError) {
      // 401 se traduce a un mensaje generico a proposito: no revelar si el
      // correo existe. El 503 si conviene distinguirlo, porque la accion del
      // usuario es distinta (esperar, no corregir la contrasena).
      if (e.status === 401) return { error: "Correo o contrasena incorrectos.", email };
      if (e.status === 503) return { error: "No hay conexion con el servidor. Intenta en un momento.", email };
      return { error: e.message, email };
    }
    return { error: "Error inesperado al iniciar sesion.", email };
  }

  // Destino directo segun rol: evita el salto por / (otra pagina + getSetup).
  // redirect() lanza internamente: debe quedar FUERA del try/catch.
  return aterrizar(user);
}

/**
 * A donde cae quien acaba de entrar, sin pasar por la raiz.
 *
 * No se llama a getSetup aqui: el layout de (app) ya redirige a onboarding
 * si falta configurar. Esperarlo en el login dejaba "Comprobando..." /
 * "Entrando..." colgado muchos segundos con el codigo del telefono ya bien.
 */
async function aterrizar(user: Session): Promise<never> {
  if (user.role === "SUPER_ADMIN") redirect("/plataforma");
  if (user.role === "AGENT") redirect("/inbox");
  redirect("/inicio");
}

/**
 * El codigo del telefono, con el reto del primer paso.
 *
 * Un codigo malo deja el reto vivo -quedan intentos- y el formulario en el
 * mismo sitio. Un reto muerto, por tiempo o por intentos, devuelve al primer
 * paso con la explicacion: seguir pidiendo codigos para un reto que ya no
 * existe seria un callejon sin salida.
 */
async function segundoPaso(challengeId: string, formData: FormData): Promise<LoginState> {
  const code = String(formData.get("code") ?? "").trim();
  const nombre = String(formData.get("nombre") ?? "") || undefined;
  const email = String(formData.get("email") ?? "") || undefined;

  if (!code) return { challengeId, nombre, email, error: "Escribe el codigo del telefono." };

  let user: Session;
  try {
    const { token, challengeId: _r, ...rest } = await completeSecondFactor(challengeId, code);
    if (!token) return { challengeId, nombre, email, error: "No se pudo completar. Intenta de nuevo." };
    user = rest;
    await createSession(token, user);
  } catch (e) {
    if (e instanceof BackendError) {
      if (e.code === "challenge_expired") {
        return { email, error: "Se paso el tiempo o hubo demasiados intentos. Vuelve a entrar con tu contrasena." };
      }
      if (e.status === 401) return { challengeId, nombre, email, error: e.message };
      if (e.status === 503) return { challengeId, nombre, email, error: "No hay conexion con el servidor. Intenta en un momento." };
      return { challengeId, nombre, email, error: e.message };
    }
    return { challengeId, nombre, email, error: "Error inesperado al iniciar sesion." };
  }

  return aterrizar(user);
}

/**
 * Salir del registro a medias y volver a la portada.
 *
 * Quien empezo a crear su cuenta y decide no seguir no tenia por donde irse:
 * con la sesion abierta, el boton atras lo devolvia a /registro, de ahi a la
 * raiz y de la raiz otra vez al asistente (ClickUp de Adriana, 14 de octubre
 * de 2026). Cierra la sesion como el boton de salir (app/logout/route.ts),
 * pero aterriza en la portada y no en el login: no esta "cerrando sesion",
 * esta dejando el registro para despues. Lo que alcanzo a guardar sigue ahi cuando vuelva a entrar.
 */
export async function salirDelRegistroAction() {
  if (await getSession()) {
    try {
      await logout();
    } catch {
      /* la cookie se borra igual */
    }
  }
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}

