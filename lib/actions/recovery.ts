"use server";

/**
 * Recuperacion de contrasena y verificacion por codigo.
 *
 * El flujo completo, ya con backend:
 *
 *  1. /recuperar pide el correo -> POST /api/auth/password/forgot, que
 *     responde 204 SIEMPRE, y se redirige a /verificar. La pantalla no puede
 *     saber si la cuenta existe, y es a proposito: si lo supiera, cualquiera
 *     podria averiguar quien tiene cuenta metiendo correos.
 *  2. El correo trae dos caminos: un enlace directo a /recuperar/nueva?token=
 *     y un codigo de 6 digitos para quien no puede abrir enlaces.
 *  3. /verificar cambia el codigo por una llave -> POST /api/auth/verify.
 *  4. /recuperar/nueva guarda la nueva -> POST /api/auth/password/reset.
 *
 * El mismo formulario de /recuperar/nueva sirve para las invitaciones del
 * equipo: la invitacion es la misma llave con mas vida.
 */

import { redirect } from "next/navigation";

import {
  BackendError,
  requestPasswordReset,
  resetPassword,
  verifyResetCode,
} from "@/lib/api";

export interface RecoverState {
  error?: string;
  /** Se conserva para no obligar a reescribir el correo tras un fallo. */
  email?: string;
}

export async function requestResetAction(
  _prev: RecoverState,
  formData: FormData,
): Promise<RecoverState> {
  const email = String(formData.get("email") ?? "").trim();

  if (!email.includes("@")) {
    return { error: "Escribe un correo valido.", email };
  }

  try {
    await requestPasswordReset(email);
  } catch (e) {
    // El 204 es incondicional: llegar aqui es un problema del servidor, no
    // una pista sobre la cuenta.
    return {
      error: e instanceof BackendError ? e.message : "No se pudo enviar el correo.",
      email,
    };
  }

  // A teclear el codigo. El enlace del correo tambien funciona, pero esta
  // pantalla deja a la persona a un paso en vez de mandarla a "revisa tu
  // buzon" y ya veremos.
  redirect(`/verificar?correo=${encodeURIComponent(email)}`);
}

export interface ResetState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function resetPasswordAction(
  _prev: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const token = String(formData.get("token") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const fieldErrors: Record<string, string> = {};
  // Mismo minimo que el registro (lib/actions/signup.ts): dos reglas distintas
  // para la misma contrasena serian un fallo esperando a ocurrir.
  if (password.length < 10) fieldErrors.password = "Minimo 10 caracteres";
  else if (password !== confirm) fieldErrors.confirm = "Las dos contrasenas no coinciden";

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };
  if (!token) return { error: "El enlace no trae el codigo de seguridad. Pide uno nuevo." };

  try {
    await resetPassword(token, password);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar la contrasena. Intentalo otra vez." };
  }

  // El login muestra el aviso de exito; la sesion no se abre sola porque el
  // backend del reset no emite JWT, y esta bien asi: estrena la contrasena.
  redirect("/login?clave=nueva");
}

export interface VerifyState {
  error?: string;
  /** Confirmacion del reenvio; no es un error pero tampoco cambia de pantalla. */
  info?: string;
}

export async function verifyCodeAction(
  _prev: VerifyState,
  formData: FormData,
): Promise<VerifyState> {
  const email = String(formData.get("email") ?? "").trim();

  if (!email.includes("@")) {
    // Sin correo no hay contra que verificar: se llego aqui sin pasar por
    // /recuperar, o el enlace perdio el parametro.
    return { error: "No sabemos a que correo llego el codigo. Vuelve a pedirlo." };
  }

  // Reenviar y verificar comparten formulario, asi que el intent se mira antes
  // que nada: no tiene sentido exigir un codigo completo para pedir otro.
  if (formData.get("intent") === "resend") {
    try {
      await requestPasswordReset(email);
    } catch (e) {
      return {
        error: e instanceof BackendError ? e.message : "No se pudo reenviar el codigo.",
      };
    }
    return { info: "Listo. Si ese correo tiene cuenta, va otro codigo en camino." };
  }

  const code = String(formData.get("code") ?? "").trim();

  if (!/^\d{6}$/.test(code)) {
    return { error: "El codigo son 6 digitos." };
  }

  let token: string;
  try {
    ({ token } = await verifyResetCode(email, code));
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo verificar el codigo. Intentalo otra vez." };
  }

  redirect(`/recuperar/nueva?token=${encodeURIComponent(token)}`);
}
