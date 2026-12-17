"use server";

import { revalidatePath } from "next/cache";

import {
  agregarContactoALista,
  BackendError,
  crearListaDeDifusion,
  getContactosDeLista,
  importarListaDeDifusion,
  quitarContactoDeLista,
  renombrarContactoDeLista,
  type ContactoDeLista,
  type ListaDeDifusion,
  type ResultadoDeLista,
} from "@/lib/api";

/**
 * Las listas de difusion de /plantillas?vista=listas: la base de clientes del
 * negocio para escribirles con una campana. Cada cambio revalida /plantillas
 * para que las listas (etiquetas "Lista: ...") salgan al dia en Segmentar chats.
 */

type Resultado<T> = { ok: true; valor: T } | { ok: false; message: string };

async function intentar<T>(hacer: () => Promise<T>, porDefecto: string, revalidar = true): Promise<Resultado<T>> {
  try {
    const valor = await hacer();
    if (revalidar) revalidatePath("/plantillas");
    return { ok: true, valor };
  } catch (e) {
    return { ok: false, message: e instanceof BackendError ? e.message : porDefecto };
  }
}

/** Importar la base de clientes en Excel. */
export async function importarListaDeDifusionAction(
  businessId: string,
  formData: FormData,
): Promise<{ ok: true; resultado: ResultadoDeLista } | { ok: false; message: string }> {
  const archivo = formData.get("file");
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { ok: false, message: "Elige el Excel con la lista." };
  }
  const canal = formData.get("channelId");
  const r = await intentar(
    () => importarListaDeDifusion(businessId, archivo, typeof canal === "string" ? canal : null),
    "No se pudo importar la lista.",
  );
  return r.ok ? { ok: true, resultado: r.valor } : r;
}

export async function contactosDeListaAction(businessId: string, listaId: string): Promise<Resultado<ContactoDeLista[]>> {
  return intentar(() => getContactosDeLista(businessId, listaId), "No se pudieron cargar los contactos.", false);
}

export async function crearListaAction(businessId: string, nombre: string): Promise<Resultado<ListaDeDifusion>> {
  return intentar(() => crearListaDeDifusion(businessId, nombre), "No se pudo crear la lista.");
}

export async function agregarContactoAction(
  businessId: string,
  listaId: string,
  nombre: string,
  telefono: string,
): Promise<Resultado<ContactoDeLista>> {
  return intentar(() => agregarContactoALista(businessId, listaId, nombre, telefono), "No se pudo agregar el contacto.");
}

export async function renombrarContactoAction(
  businessId: string,
  listaId: string,
  conversationId: string,
  nombre: string,
): Promise<Resultado<ContactoDeLista>> {
  return intentar(
    () => renombrarContactoDeLista(businessId, listaId, conversationId, nombre),
    "No se pudo cambiar el nombre.",
  );
}

export async function quitarContactoAction(
  businessId: string,
  listaId: string,
  conversationId: string,
): Promise<Resultado<null>> {
  return intentar(
    async () => {
      await quitarContactoDeLista(businessId, listaId, conversationId);
      return null;
    },
    "No se pudo quitar de la lista.",
  );
}
