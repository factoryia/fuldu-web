"use server";

import { revalidatePath } from "next/cache";

import {
  addAgent,
  BackendError,
  createPack,
  deletePack,
  guardarNumerosDelMiembro,
  setAgentEnabled,
  updatePack,
  updateTeamMember,
} from "@/lib/api";

export interface AddAgentState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  addedAt?: number;
}

export async function addAgentAction(
  businessId: string,
  _prev: AddAgentState,
  formData: FormData,
): Promise<AddAgentState> {
  // Sin contrasena a proposito: el alta manda una invitacion por correo y el
  // asesor elige la suya. Aqui ya no viaja ninguna clave que comunicar "por
  // un canal seguro".
  const values = {
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    jobTitle: String(formData.get("jobTitle") ?? "").trim(),
    packId: String(formData.get("packId") ?? "").trim(),
  };

  const fieldErrors: Record<string, string> = {};
  if (!values.name) fieldErrors.name = "Obligatorio";
  if (!values.email.includes("@")) fieldErrors.email = "Correo no valido";
  if (values.jobTitle.length > 40) fieldErrors.jobTitle = "Maximo 40 caracteres";

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  try {
    await addAgent(businessId, {
      name: values.name,
      email: values.email,
      jobTitle: values.jobTitle,
      packId: values.packId || undefined,
    });
  } catch (e) {
    if (e instanceof BackendError) {
      if (e.status === 409) return { fieldErrors: { email: e.message }, values };
      return { error: e.message, values };
    }
    return { error: "Error inesperado al invitar al asesor.", values };
  }

  revalidatePath("/equipo");
  return { addedAt: Date.now() };
}

export async function changeJobTitleAction(
  businessId: string,
  userId: string,
  jobTitle: string,
) {
  try {
    await updateTeamMember(businessId, userId, { jobTitle });
    revalidatePath("/equipo");
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, message: e instanceof BackendError ? e.message : "Error" };
  }
}

export async function changePackAction(
  businessId: string,
  userId: string,
  packId: string,
) {
  try {
    await updateTeamMember(businessId, userId, { packId });
    revalidatePath("/equipo");
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, message: e instanceof BackendError ? e.message : "Error" };
  }
}

export async function savePackAction(
  businessId: string,
  packId: string | null,
  name: string,
  permissions: string[],
) {
  try {
    if (packId) {
      await updatePack(businessId, packId, { name, permissions });
    } else {
      await createPack(businessId, { name, permissions });
    }
    revalidatePath("/equipo");
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, message: e instanceof BackendError ? e.message : "Error" };
  }
}

export async function deletePackAction(businessId: string, packId: string) {
  try {
    await deletePack(businessId, packId);
    revalidatePath("/equipo");
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, message: e instanceof BackendError ? e.message : "Error" };
  }
}

export async function toggleAgentAction(businessId: string, userId: string, enabled: boolean) {
  try {
    await setAgentEnabled(businessId, userId, enabled);
    revalidatePath("/equipo");
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, message: e instanceof BackendError ? e.message : "Error" };
  }
}

/** Que numeros ve esa persona en la bandeja; vacio, todos (Urbrands, 9 nov 2026). */
export async function guardarNumerosAction(businessId: string, userId: string, channelIds: string[]) {
  try {
    await guardarNumerosDelMiembro(businessId, userId, channelIds);
    revalidatePath("/equipo");
    return { ok: true as const };
  } catch (e) {
    return { ok: false as const, message: e instanceof BackendError ? e.message : "No se pudo guardar." };
  }
}
