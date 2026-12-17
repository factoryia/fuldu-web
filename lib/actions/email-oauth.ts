"use server";

import { BackendError, startEmailOauth } from "@/lib/api";

export interface EmailOauthStart {
  url?: string;
  error?: string;
}

/**
 * Pide la URL del dialogo del proveedor.
 *
 * Es una server action porque el backend no es visible desde el navegador y el
 * token de sesion vive en la cookie del servidor. El redirect lo hace el
 * cliente con la URL que vuelve: un redirect() de servidor aqui perderia el
 * historial del boton y el "atras" del navegador se volveria raro.
 */
export async function startEmailOauthAction(
  businessId: string,
  provider: "google" | "microsoft",
): Promise<EmailOauthStart> {
  try {
    const r = await startEmailOauth(businessId, provider);
    return { url: r.url };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo abrir el dialogo del proveedor." };
  }
}
