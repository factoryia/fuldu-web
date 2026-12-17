"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { BackendError, connectInbox, createBusiness } from "@/lib/api";
import type { InboxProvider } from "@/types";

export interface CreateBusinessState {
  error?: string;
  /** Errores por campo, para pintarlos junto al input correspondiente. */
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
}

const SLUG_RE = /^[a-z0-9]([a-z0-9-]{1,48}[a-z0-9])?$/;
const E164_RE = /^\+[1-9]\d{7,14}$/;

export async function createBusinessAction(
  _prev: CreateBusinessState,
  formData: FormData,
): Promise<CreateBusinessState> {
  const provider = (String(formData.get("provider") ?? "META")) as InboxProvider;

  const values = {
    name: String(formData.get("name") ?? "").trim(),
    slug: String(formData.get("slug") ?? "").trim(),
    ownerName: String(formData.get("ownerName") ?? "").trim(),
    ownerEmail: String(formData.get("ownerEmail") ?? "").trim(),
    ownerPassword: String(formData.get("ownerPassword") ?? ""),
    apiKey: String(formData.get("apiKey") ?? "").trim(),
    senderPhone: String(formData.get("senderPhone") ?? "").trim(),
  };

  // Validacion en el servidor que replica la del backend. No la sustituye:
  // el backend sigue siendo la autoridad, esto solo evita un viaje inutil.
  const fieldErrors: Record<string, string> = {};
  if (!values.name) fieldErrors.name = "Obligatorio";
  if (!SLUG_RE.test(values.slug))
    fieldErrors.slug = "Solo minusculas, digitos y guiones (3-50 caracteres)";
  if (!values.ownerName) fieldErrors.ownerName = "Obligatorio";
  if (!values.ownerEmail.includes("@")) fieldErrors.ownerEmail = "Correo no valido";
  if (values.ownerPassword.length < 10) fieldErrors.ownerPassword = "Minimo 10 caracteres";

  // Solo los proveedores que aporta el cliente exigen credenciales.
  if (provider === "YCLOUD") {
    if (!values.apiKey) fieldErrors.apiKey = "YCloud necesita la API key del cliente";
    if (!E164_RE.test(values.senderPhone))
      fieldErrors.senderPhone = "Formato E.164, por ejemplo +573001112233";
  }

  if (Object.keys(fieldErrors).length > 0) {
    // La API key no se devuelve al formulario: no debe reaparecer en el HTML.
    return { fieldErrors, values: { ...values, apiKey: "" }, };
  }

  try {
    await createBusiness({
      name: values.name,
      slug: values.slug,
      ownerName: values.ownerName,
      ownerEmail: values.ownerEmail,
      ownerPassword: values.ownerPassword,
      provider,
      apiKey: provider === "YCLOUD" ? values.apiKey : undefined,
      senderPhone: provider === "YCLOUD" ? values.senderPhone : undefined,
    });
  } catch (e) {
    const safeValues = { ...values, apiKey: "" };

    if (e instanceof BackendError) {
      if (e.status === 409) {
        const field = /correo|email/i.test(e.message) ? "ownerEmail" : "slug";
        return { fieldErrors: { [field]: e.message }, values: safeValues };
      }
      // 400 del backend: falta un dato, no es un fallo del sistema.
      if (e.status === 400) {
        return { fieldErrors: { apiKey: e.message }, values: safeValues };
      }
      // 502: el negocio quedo creado en PENDING aunque el proveedor fallara.
      if (e.status === 502) {
        return {
          error:
            provider === "YCLOUD"
              ? "El negocio se creo, pero YCloud rechazo la conexion. Revisa que la API key " +
                "y el numero remitente sean correctos, y reintenta desde la lista."
              : "El negocio se creo, pero Chatwoot no respondio. Aparecera como pendiente " +
                "y podras reintentar la conexion desde la lista.",
          values: safeValues,
        };
      }
      return { error: e.message, values: safeValues };
    }
    return { error: "Error inesperado al crear el negocio.", values: safeValues };
  }

  revalidatePath("/negocios");
  redirect("/negocios");
}

export async function connectAction(
  id: string,
  credentials?: { apiKey?: string; senderPhone?: string },
) {
  try {
    await connectInbox(id, credentials);
    revalidatePath("/negocios");
    return { ok: true as const };
  } catch (e) {
    const message = e instanceof BackendError ? e.message : "Error inesperado";
    return { ok: false as const, message };
  }
}
