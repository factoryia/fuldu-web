"use server";

import { limpiarDocumento, problemaDelDocumento } from "@/lib/documento-del-titular";
import { redirect } from "next/navigation";

import {
  BackendError,
  completeSetup,
  saveCategory,
  saveChannel,
  saveIdentity,
  savePlan,
  uploadFile,
} from "@/lib/api";

export interface StepState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

/** Tamano maximo del logo. Lo que se guarda es la clave, pero subir 20 MB para
 *  mostrarlos a 96 px es tirar ancho de banda de quien se esta registrando. */
const MAX_LOGO_BYTES = 2 * 1024 * 1024;

/**
 * Tiene que ser un subconjunto de la lista blanca de FileService en el backend.
 *
 * SVG queda fuera a proposito, y no por descuido: un SVG puede traer <script>
 * dentro, asi que servirlo es abrir un XSS. El backend ya lo rechaza; ofrecerlo
 * aqui solo conseguia que alguien eligiera un archivo para que se lo tumbaran
 * despues. Para un logo, PNG o WEBP sobran.
 */
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

/**
 * Traduce un fallo del backend a algo que se pueda leer.
 *
 * Los mensajes del dominio ya son claros, pero los que rebotan de un proveedor
 * externo llegan con su respuesta cruda pegada detras
 * ("... -> 401 UNAUTHORIZED: {error:{...}}"). Eso no lo lee nadie: se corta en
 * la primera llave y se queda la frase util.
 */
function explain(e: unknown, fallback: string): StepState {
  if (!(e instanceof BackendError)) return { error: fallback };

  if (e.status === 503) {
    return { error: "No hay conexion con el servidor. Intenta en un momento." };
  }

  const limpio = e.message.split(/[:(]?\s*[{[]/)[0].trim().replace(/[:\s]+$/, "");
  return { error: limpio || fallback };
}

/** Si el proveedor rechazo las credenciales, y no otra cosa. */
function esCredencialRechazada(e: unknown) {
  return (
    e instanceof BackendError &&
    /unauthorized|api key|apikey|invalid_api_key|401|403/i.test(e.message)
  );
}

export async function saveIdentityAction(
  _prev: StepState,
  formData: FormData,
): Promise<StepState> {
  const legalType = String(formData.get("legalType") ?? "");
  const taxId = limpiarDocumento(String(formData.get("taxId") ?? ""));
  const name = String(formData.get("name") ?? "").trim();
  const logo = formData.get("logo");
  // El logo que ya tenia: si no se elige otro, se conserva (vacio = lo quito).
  const logoGuardado = String(formData.get("logoKey") ?? "").trim() || undefined;

  const fieldErrors: Record<string, string> = {};
  if (legalType !== "NATURAL" && legalType !== "COMPANY") {
    fieldErrors.legalType = "Elige si es persona natural o empresa";
  } else {
    const problema = problemaDelDocumento(legalType, taxId);
    if (problema) fieldErrors.taxId = problema;
  }
  if (!name) fieldErrors.name = "Obligatorio";
  else if (name.length > 255) fieldErrors.name = "Maximo 255 caracteres";

  if (logo instanceof File && logo.size > 0) {
    if (!LOGO_TYPES.includes(logo.type)) {
      fieldErrors.logo = "Usa PNG, JPG o WEBP. El SVG no se admite por seguridad.";
    } else if (logo.size > MAX_LOGO_BYTES) {
      fieldErrors.logo = "Maximo 2 MB";
    }
  }

  if (Object.keys(fieldErrors).length > 0) return { fieldErrors };

  try {
    // El archivo se sube primero y aparte: lo que se guarda con el negocio es
    // la clave que devuelve el almacen, nunca los bytes.
    let logoKey: string | undefined = logoGuardado;
    if (logo instanceof File && logo.size > 0) {
      logoKey = (await uploadFile(logo)).key;
    }

    await saveIdentity({ legalType, taxId, name, logoKey });
  } catch (e) {
    // Si lo que fallo fue la imagen, el error va en la imagen: mandarlo arriba
    // haria buscar el problema en los campos de texto, que estaban bien.
    if (e instanceof BackendError && /archivo|tipo|file|vacio/i.test(e.message)) {
      return { fieldErrors: { logo: explain(e, "No se pudo subir la imagen.").error! } };
    }
    return explain(e, "No se pudieron guardar los datos.");
  }

  redirect("/onboarding/rubro");
}

export async function saveCategoryAction(
  _prev: StepState,
  formData: FormData,
): Promise<StepState> {
  const category = String(formData.get("category") ?? "");
  if (!category) return { error: "Elige a que se dedica tu negocio." };

  try {
    await saveCategory(category, formData.getAll("modules").map(String));
  } catch (e) {
    return explain(e, "No se pudo guardar el rubro.");
  }

  redirect("/onboarding/plan");
}

export async function savePlanAction(
  _prev: StepState,
  formData: FormData,
): Promise<StepState> {
  const plan = String(formData.get("plan") ?? "");
  if (!plan) return { error: "Elige un plan." };

  try {
    await savePlan(plan);
  } catch (e) {
    return explain(e, "No se pudo guardar el plan.");
  }

  redirect("/onboarding/canal");
}

export async function saveChannelAction(
  _prev: StepState,
  formData: FormData,
): Promise<StepState> {
  const choice = String(formData.get("choice") ?? "");
  const apiKey = String(formData.get("apiKey") ?? "").trim();
  const senderPhone = String(formData.get("senderPhone") ?? "").trim();

  if (!choice) return { error: "Elige como quieres conectar WhatsApp." };

  if (choice === "OWN_PROVIDER") {
    const fieldErrors: Record<string, string> = {};
    if (!apiKey) fieldErrors.apiKey = "Necesitamos tu API key";
    if (!/^\+[1-9]\d{7,14}$/.test(senderPhone)) {
      fieldErrors.senderPhone = "Formato internacional, por ejemplo +573001112233";
    }
    if (Object.keys(fieldErrors).length > 0) return { fieldErrors };
  }

  try {
    await saveChannel(
      choice === "OWN_PROVIDER" ? { choice, apiKey, senderPhone } : { choice },
    );
  } catch (e) {
    // La eleccion ya quedo guardada en el servidor aunque la conexion falle:
    // el paso se reintenta sin volver a elegir.
    //
    // Una credencial rechazada se senala en su campo y no arriba: el problema
    // esta en lo que se escribio, y ahi es donde hay que mirar.
    if (choice === "OWN_PROVIDER" && esCredencialRechazada(e)) {
      return {
        fieldErrors: {
          apiKey: "Tu proveedor rechazo esta API key. Copiala de nuevo desde su panel.",
        },
      };
    }

    return explain(e, "No se pudo conectar el canal. Revisa los datos e intenta de nuevo.");
  }

  // Con Meta la eleccion no conecta nada: solo deja al negocio apuntando a
  // Meta y en PENDING. Lo que conecta es el dialogo del Embedded Signup, y por
  // eso hay un paso mas antes de dar el alta por terminada.
  redirect(choice === "OWN_PROVIDER" ? "/onboarding/listo" : "/onboarding/canal/meta");
}

export async function completeSetupAction(): Promise<void> {
  await completeSetup();
  redirect("/inbox");
}
