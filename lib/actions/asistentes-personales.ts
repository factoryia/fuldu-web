"use server";

import { BackendError } from "@/lib/api";
import { cambiarAudioDelPlan, cambiarDisponibilidadPersonal, escribirPersonal, sesionPersonal, type Preferencias } from "@/lib/asistentes-personales";
import { esUuid, telefonoInternacional } from "@/lib/estado-asistente-personal";

type Resultado = { success?: boolean; error?: string; conflict?: boolean; enabled?: boolean };
class ValidacionPersonal extends Error {}

type Operacion = "crear" | "estado" | "vinculo" | "estadoVinculo" | "traslado" | "preferencias" | "herramientas" | "capabilities";
const RUTAS = {
  crear: "", estado: "/status", vinculo: "/binding", estadoVinculo: "/binding/status",
  traslado: "/binding/transfer", preferencias: "/preferences", herramientas: "/tools", capabilities: "/capabilities/audio",
};

function campo(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function revision(form: FormData, name: string) {
  const text = campo(form, name);
  const value = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(value)) throw new ValidacionPersonal("Actualiza la página para obtener la revisión.");
  return value;
}

function uuid(form: FormData, name: string) {
  const value = campo(form, name);
  if (!esUuid(value)) throw new ValidacionPersonal("Completa las selecciones requeridas.");
  return value;
}

function cuerpo(op: Operacion, form: FormData) {
  if (op === "crear") {
    const name = campo(form, "name");
    if (!name || name.length > 100) throw new ValidacionPersonal("El nombre debe tener entre 1 y 100 caracteres.");
    return { name, ownerId: uuid(form, "ownerId") };
  }
  const base = { revision: revision(form, "revision") };
  if (op === "capabilities") {
    const enabled = campo(form, "enabled");
    if (enabled !== "true" && enabled !== "false") throw new ValidacionPersonal("Elige si las notas de voz deben estar habilitadas.");
    return { ...base, enabled: enabled === "true" };
  }
  if (op === "preferencias") {
    const preferences = {
      name: campo(form, "name"), personality: campo(form, "personality"), instructions: campo(form, "instructions"),
      tone: campo(form, "tone"), interactionPreferences: campo(form, "interactionPreferences"),
      responseMode: campo(form, "responseMode"),
    };
    const p = preferences;
    if (!p.name || p.name.length > 100 || p.personality.length > 1000 || p.instructions.length > 4000
        || p.tone.length > 200 || p.interactionPreferences.length > 1000
        || !["TEXT", "AUDIO", "AUTO"].includes(p.responseMode)) throw new ValidacionPersonal("Revisa el nombre, los límites y la modalidad de respuesta.");
    return { ...base, preferences: preferences as Preferencias };
  }
  if (op === "herramientas") return { ...base, keys: form.getAll("keys").filter((key) => typeof key === "string") };
  if (op === "estado" || op === "estadoVinculo") {
    const status = campo(form, "status");
    if (!["ACTIVE", "SUSPENDED", ...(op === "estadoVinculo" ? ["REVOKED"] : [])].includes(status)) {
      throw new ValidacionPersonal("Elige un estado válido.");
    }
    return { ...base, status };
  }
  const line = { ...base, channelId: uuid(form, "channelId") };
  if (op === "vinculo") {
    const phone = telefonoInternacional(campo(form, "phone"));
    if (!phone) throw new ValidacionPersonal("Ingresa un número válido con indicativo internacional.");
    return { ...line, phone };
  }
  const legacy = campo(form, "legacy").split(":");
  if (legacy.length !== 3 || !esUuid(legacy[0]) || !/^\d+$/.test(legacy[1])
      || !Number.isSafeInteger(Number(legacy[1])) || !["true", "false"].includes(legacy[2])) {
    throw new ValidacionPersonal("Selecciona un acceso general vigente.");
  }
  return { ...line, legacyId: legacy[0], legacyRevision: Number(legacy[1]), legacyEnabled: legacy[2] === "true" };
}

function resultado(error: unknown) {
  if (error instanceof BackendError) {
    if (error.status === 409) return { conflict: true, error: "El recurso cambió o existe una colisión. Se recargaron los datos. Revisa la operación antes de confirmarla otra vez." };
    if (error.status === 401 || error.status === 403) return { error: "Tu sesión no tiene acceso para realizar esta operación." };
    if (error.status === 422 && error.code === "personal_audio_restricted") return { conflict: true, error: error.message };
    if (error.status === 400 || error.status === 422) return { error: error.message };
    return { error: "No se pudo confirmar el resultado. Actualiza la página para comprobarlo antes de volver a guardar." };
  }
  return { error: error instanceof ValidacionPersonal ? error.message : "No se pudo guardar la operación." };
}

export async function guardarAsistentePersonal(
  businessId: string, actorId: string, assistantId: string | null, op: Operacion, form: FormData,
): Promise<Resultado> {
  try {
    const session = await sesionPersonal();
    if (session.user.userId !== actorId || session.user.businessId !== businessId
        || !esUuid(businessId) || !Object.hasOwn(RUTAS, op)
        || (op === "crear" ? assistantId !== null : !assistantId || !esUuid(assistantId))) {
      throw new BackendError(403, "personal_access", "Acceso restringido");
    }
    await escribirPersonal(businessId, assistantId, RUTAS[op], cuerpo(op, form));
    return { success: true };
  } catch (error) {
    return resultado(error);
  }
}

export async function guardarAudioDelPlan(planId: string, actorId: string, revision: number,
                                        enabled: boolean): Promise<Resultado> {
  try {
    const session = await sesionPersonal();
    if (session.user.userId !== actorId || session.user.role !== "SUPER_ADMIN" || !esUuid(planId)
        || !Number.isSafeInteger(revision) || revision < 0 || typeof enabled !== "boolean") {
      throw new BackendError(403, "personal_access", "Acceso restringido");
    }
    await cambiarAudioDelPlan(planId, revision, enabled);
    return { success: true };
  } catch (error) {
    return resultado(error);
  }
}

export async function guardarModuloPersonal(businessId: string, actorId: string, enabled: boolean): Promise<Resultado> {
  try {
    const session = await sesionPersonal();
    if (session.user.userId !== actorId || session.user.role !== "SUPER_ADMIN" || !esUuid(businessId)
        || typeof enabled !== "boolean") throw new BackendError(403, "personal_access", "Acceso restringido");
    const guardado = await cambiarDisponibilidadPersonal(businessId, enabled);
    return { success: true, enabled: guardado.enabled };
  } catch (error) {
    return resultado(error);
  }
}
