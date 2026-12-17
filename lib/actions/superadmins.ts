"use server";

import { revalidatePath } from "next/cache";

import { BackendError, changeSuperAdmin, createSuperAdmin } from "@/lib/api";

/**
 * Las cuentas de superadministrador, desde el panel de plataforma.
 *
 * <b>Ninguna accion comprueba permisos aqui</b>, igual que `planes.ts`: el
 * backend responde 403 a quien no sea un superadministrador activo, y esa es la
 * reja de verdad. Lo que si se hace aqui es no fiarse de los argumentos: una
 * accion de servidor se puede llamar desde fuera con lo que se quiera, asi que
 * la operacion y el id se validan antes de armar una URL con ellos.
 *
 * <b>La contrasena de confirmacion no vuelve nunca al navegador.</b> Los
 * estados de error devuelven lo que se escribio en el nombre y el correo para
 * no perderlo, pero la contrasena se vuelve a pedir: devolverla seria dejarla
 * en el HTML de la respuesta.
 */

const RUTA = "/superadmin/administradores";

const OPERACIONES = ["deactivate", "reactivate", "invitation"] as const;
export type OperacionSuperAdmin = (typeof OPERACIONES)[number];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface NuevoSuperAdminState {
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Lo escrito en nombre y correo. Nunca la contrasena. */
  values?: { name?: string; email?: string };
  savedAt?: number;
  /** A quien salio la invitacion, para el aviso. */
  invitedEmail?: string;
}

export interface ConfirmacionState {
  error?: string;
  fieldErrors?: Record<string, string>;
  doneAt?: number;
}

function confirmacionDe(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const code = String(formData.get("code") ?? "").trim();
  return { password, code: code || undefined };
}

/**
 * Lo que se le dice a la persona cuando el backend dice que no.
 *
 * El 401 va aparte: aqui casi siempre significa que a quien mira lo acaban de
 * desactivar -sus sesiones mueren en la siguiente peticion- y "credenciales
 * invalidas" no le diria que paso.
 */
function textoDelFallo(e: unknown, porDefecto: string): string {
  if (!(e instanceof BackendError)) return porDefecto;
  if (e.status === 401) return "Tu sesion ya no es valida. Vuelve a entrar.";
  return e.message;
}

export async function createSuperAdminAction(
  _prev: NuevoSuperAdminState,
  formData: FormData,
): Promise<NuevoSuperAdminState> {
  const values = {
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
  };
  const { password, code } = confirmacionDe(formData);

  const fieldErrors: Record<string, string> = {};
  if (!values.name) fieldErrors.name = "Obligatorio";
  else if (values.name.length > 120) fieldErrors.name = "Maximo 120 caracteres";
  if (!values.email.includes("@")) fieldErrors.email = "Correo no valido";
  if (!password) fieldErrors.password = "Confirma con tu contrasena";

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  try {
    await createSuperAdmin({ name: values.name, email: values.email, password, code });
  } catch (e) {
    if (e instanceof BackendError) {
      // 409: el correo ya tiene cuenta -de un superadministrador, de un dueno o
      // de un asesor-. No se le cambia el rol a nadie: se dice junto al campo.
      if (e.status === 409) return { fieldErrors: { email: e.message }, values };
      if (e.code === "reauthentication_failed") {
        return { fieldErrors: { password: e.message }, values };
      }
    }
    return { error: textoDelFallo(e, "No se pudo crear la cuenta."), values };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now(), invitedEmail: values.email.toLowerCase() };
}

/**
 * Desactivar, reactivar o reenviar la invitacion, siempre con la confirmacion
 * de quien actua. Se ata con `bind` a la operacion y a la cuenta.
 */
export async function changeSuperAdminAction(
  operacion: OperacionSuperAdmin,
  userId: string,
  _prev: ConfirmacionState,
  formData: FormData,
): Promise<ConfirmacionState> {
  if (!OPERACIONES.includes(operacion) || !UUID.test(userId)) {
    return { error: "Operacion no valida." };
  }

  const { password, code } = confirmacionDe(formData);
  if (!password) return { fieldErrors: { password: "Confirma con tu contrasena" } };

  try {
    await changeSuperAdmin(operacion, userId, { password, code });
  } catch (e) {
    if (e instanceof BackendError && e.code === "reauthentication_failed") {
      return { fieldErrors: { password: e.message } };
    }
    return { error: textoDelFallo(e, "No se pudo completar la operacion.") };
  }

  revalidatePath(RUTA);
  return { doneAt: Date.now() };
}
