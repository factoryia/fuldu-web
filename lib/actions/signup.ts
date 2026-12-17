"use server";

import { redirect } from "next/navigation";

import { BackendError, login, signup } from "@/lib/api";
import { createSession } from "@/lib/session";
import type { InboxProvider } from "@/types";

export interface SignupState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
}

const SLUG_RE = /^[a-z0-9]([a-z0-9-]{1,48}[a-z0-9])?$/;

/** Convierte "Zyntek.SAS" en "zyntek-sas". */
function toSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

/**
 * Cuantas veces se reintenta con sufijo si el identificador ya existe.
 *
 * El choque se resuelve solo porque el identificador ya no se pide: quien se
 * registra no lo escribio, asi que no puede "elegir otro". Dos empresas pueden
 * llamarse igual con todo el derecho, y mandarlas a cambiarse el nombre para
 * salvar un detalle de URL seria absurdo.
 *
 * El 409 se lanza en BusinessService antes de escribir nada (existsBySlug), asi
 * que un reintento no deja rastro. El limite existe para que un error mal
 * clasificado no se convierta en un bucle contra el backend.
 */
const MAX_INTENTOS_DE_SLUG = 5;

/** El 409 del backend puede ser por correo o por identificador. */
const esConflictoDeCorreo = (mensaje: string) => /correo|email/i.test(mensaje);

/**
 * El alta no pregunta por el proveedor de la bandeja.
 *
 * Elegir entre Chatwoot y YCloud (y escribir una API key) es una decision de
 * configuracion, no de registro: quien se apunta todavia no sabe que va a
 * necesitar. Vive en Ajustes → Cuentas, que ya sabe conectar, reconectar y
 * cambiar de proveedor avisando de las consecuencias.
 *
 * El backend exige `provider` (@NotNull en SignupRequest), asi que se manda el
 * gestionado por defecto y el dueno lo cambia despues si hace falta.
 */
const PROVEEDOR_POR_DEFECTO: InboxProvider = "META";

export async function signupAction(
  _prev: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const values = {
    businessName: String(formData.get("businessName") ?? "").trim(),
    ownerName: String(formData.get("ownerName") ?? "").trim(),
    ownerEmail: String(formData.get("ownerEmail") ?? "").trim(),
    ownerPassword: String(formData.get("ownerPassword") ?? ""),
    ownerPasswordConfirm: String(formData.get("ownerPasswordConfirm") ?? ""),
  };

  const slugBase = toSlug(values.businessName);

  const fieldErrors: Record<string, string> = {};
  if (!values.businessName) fieldErrors.businessName = "Obligatorio";
  // El identificador ya no se pide, pero el backend lo exige con formato: si
  // el nombre no da para uno valido (por ejemplo "S.A." o solo simbolos), el
  // problema esta en el nombre y ahi hay que senalarlo.
  else if (!SLUG_RE.test(slugBase))
    fieldErrors.businessName = "Usa al menos tres letras o numeros.";
  if (!values.ownerName) fieldErrors.ownerName = "Obligatorio";
  if (!values.ownerEmail.includes("@")) fieldErrors.ownerEmail = "Correo no valido";
  if (values.ownerPassword.length < 10) fieldErrors.ownerPassword = "Minimo 10 caracteres";
  else if (values.ownerPassword !== values.ownerPasswordConfirm)
    fieldErrors.ownerPasswordConfirm = "Las dos contrasenas no coinciden";

  const safe = { ...values, ownerPassword: "", ownerPasswordConfirm: "" };
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values: safe };

  try {
    // Si el identificador esta cogido se reintenta con sufijo, sin molestar a
    // nadie: "zyntek-sas", "zyntek-sas-2"...
    for (let intento = 1; ; intento++) {
      // El recorte a 46 puede caer justo detras de un guion; sin limpiarlo
      // saldria "...alimentos-y--2".
      const slug =
        intento === 1
          ? slugBase
          : `${slugBase.slice(0, 46).replace(/-+$/, "")}-${intento}`;

      try {
        await signup({
          businessName: values.businessName,
          slug,
          ownerName: values.ownerName,
          ownerEmail: values.ownerEmail,
          ownerPassword: values.ownerPassword,
          provider: PROVEEDOR_POR_DEFECTO,
        });
        break;
      } catch (e) {
        const puedeReintentarse =
          e instanceof BackendError &&
          e.status === 409 &&
          !esConflictoDeCorreo(e.message) &&
          intento < MAX_INTENTOS_DE_SLUG;

        if (!puedeReintentarse) throw e;
      }
    }

    // Entrar automaticamente: pedir la contrasena otra vez justo despues de
    // escribirla es una friccion sin ninguna ventaja.
    const { token, challengeId: _reto, ...user } = await login(values.ownerEmail, values.ownerPassword);
    // Una cuenta recien creada no tiene el segundo paso: si aun asi no viene
    // token, se manda a entrar a mano en vez de dejar una sesion vacia.
    if (!token) redirect("/login");
    await createSession(token, user);
  } catch (e) {
    if (e instanceof BackendError) {
      if (e.status === 403) return { error: e.message, values: safe };
      if (e.status === 409) {
        // Un choque de identificador que sobrevive a los reintentos ya no es
        // algo que el usuario pueda arreglar escribiendo mejor: se cuenta como
        // problema del nombre, que es lo unico que controla.
        return esConflictoDeCorreo(e.message)
          ? { fieldErrors: { ownerEmail: e.message }, values: safe }
          : {
              fieldErrors: {
                businessName: "Ya hay demasiadas empresas con ese nombre. Prueba con otro.",
              },
              values: safe,
            };
      }
      // El 400 ya no puede venir de una API key (el alta no la pide): se
      // muestra arriba, porque atarlo a un campo que no existe lo dejaria
      // invisible.
      return { error: e.message, values: safe };
    }
    return { error: "No se pudo completar el registro. Intenta de nuevo.", values: safe };
  }

  // Al asistente, no a la bandeja: la cuenta existe pero el negocio todavia no
  // tiene ni documento, ni rubro, ni canal por donde recibir un solo mensaje.
  //
  // Fuera del try: redirect() lanza internamente y el catch lo capturaria.
  redirect("/onboarding/negocio");
}
