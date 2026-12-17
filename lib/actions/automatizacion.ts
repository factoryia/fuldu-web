"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  checkAutomationTemplate,
  confirmAutomationTemplate,
  confirmContactExclusion,
  createPermissionVersion,
  disableTemplateAutomation,
  dismissContactExclusion,
  enableTemplateAutomation,
  registerContactExclusion,
  reviewAutomationSend,
  revokeContactExclusion,
  saveTemplateAutomation,
} from "@/lib/api";
import {
  validarConfiguracion,
  validarTextos,
  type ConfiguracionDelFormulario,
  type TextosDelFormulario,
} from "@/lib/automatizacion";
import type { AutomationBodyParam, AutomationTemplateCheck, ExclusionScope } from "@/types";

const RUTA = "/plantillas";

/** Lo que vuelve a la pantalla de cualquier accion: un error legible o nada. */
export interface ResultadoDeAccion {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Los motivos por los que no se pudo encender. */
  blockers?: string[];
}

function mensaje(e: unknown, porDefecto: string) {
  return e instanceof BackendError ? e.message : porDefecto;
}

// ============================================================ configuracion

export interface ConfiguracionState extends ResultadoDeAccion {
  values?: ConfiguracionDelFormulario;
}

export async function guardarConfiguracionAction(
  businessId: string,
  _prev: ConfiguracionState,
  formData: FormData,
): Promise<ConfiguracionState> {
  const values: ConfiguracionDelFormulario = {
    templateName: String(formData.get("templateName") ?? "").trim(),
    templateLanguage: String(formData.get("templateLanguage") ?? "").trim(),
    bodyParam: (String(formData.get("bodyParam") ?? "NONE") as AutomationBodyParam),
    nameFallback: String(formData.get("nameFallback") ?? "").trim(),
    optOutButtonIndex: String(formData.get("optOutButtonIndex") ?? "").trim(),
    firstSendAt: String(formData.get("firstSendAt") ?? "").trim(),
    followUpAt: String(formData.get("followUpAt") ?? "").trim(),
    requiredTags: formData.getAll("requiredTags").map(String).filter(Boolean),
    reservedTag: String(formData.get("reservedTag") ?? ""),
    agentId: String(formData.get("agentId") ?? ""),
  };
  const fieldErrors = validarConfiguracion(values);
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };
  try {
    await saveTemplateAutomation(businessId, {
      ...values,
      nameFallback: values.nameFallback || null,
      optOutButtonIndex: values.optOutButtonIndex === "" ? null : Number(values.optOutButtonIndex),
    });
  } catch (e) {
    return { error: mensaje(e, "No se pudo guardar la configuracion."), values };
  }
  revalidatePath(RUTA);
  return { ok: true, values };
}

// ================================================================ plantilla

export interface PlantillaState extends ResultadoDeAccion {
  check?: AutomationTemplateCheck;
}

export async function verificarPlantillaAction(businessId: string): Promise<PlantillaState> {
  try {
    const check = await checkAutomationTemplate(businessId);
    revalidatePath(RUTA);
    return { ok: true, check };
  } catch (e) {
    return { error: mensaje(e, "No se pudo leer la plantilla de Meta.") };
  }
}

export async function confirmarPlantillaAction(businessId: string, fingerprint: string): Promise<ResultadoDeAccion> {
  try {
    await confirmAutomationTemplate(businessId, fingerprint);
  } catch (e) {
    return { error: mensaje(e, "No se pudo confirmar la plantilla.") };
  }
  revalidatePath(RUTA);
  return { ok: true };
}

// =================================================================== textos

export interface TextosState extends ResultadoDeAccion {
  values?: TextosDelFormulario;
}

export async function guardarTextosAction(
  businessId: string,
  _prev: TextosState,
  formData: FormData,
): Promise<TextosState> {
  const values: TextosDelFormulario = {
    questionText: String(formData.get("questionText") ?? ""),
    yesLabel: String(formData.get("yesLabel") ?? ""),
    noLabel: String(formData.get("noLabel") ?? ""),
    ackYes: String(formData.get("ackYes") ?? ""),
    ackNo: String(formData.get("ackNo") ?? ""),
    optOutAck: String(formData.get("optOutAck") ?? ""),
    validityDays: String(formData.get("validityDays") ?? ""),
    askExpiryDays: String(formData.get("askExpiryDays") ?? ""),
    legalReference: String(formData.get("legalReference") ?? ""),
  };
  const fieldErrors = validarTextos(values);
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };
  try {
    await createPermissionVersion(businessId, {
      questionText: values.questionText.trim(),
      yesLabel: values.yesLabel.trim(),
      noLabel: values.noLabel.trim(),
      ackYes: values.ackYes.trim(),
      ackNo: values.ackNo.trim(),
      optOutAck: values.optOutAck.trim(),
      validityDays: Number(values.validityDays),
      askExpiryDays: Number(values.askExpiryDays),
      legalReference: values.legalReference.trim() || null,
    });
  } catch (e) {
    return { error: mensaje(e, "No se pudo guardar la version de los textos."), values };
  }
  revalidatePath(RUTA);
  return { ok: true, values };
}

// ========================================================= encender / apagar

export async function encenderAction(businessId: string): Promise<ResultadoDeAccion> {
  try {
    const r = await enableTemplateAutomation(businessId);
    revalidatePath(RUTA);
    return r.enabled ? { ok: true } : { blockers: r.blockers };
  } catch (e) {
    return { error: mensaje(e, "No se pudo encender la automatizacion.") };
  }
}

export async function apagarAction(businessId: string): Promise<ResultadoDeAccion> {
  try {
    await disableTemplateAutomation(businessId);
  } catch (e) {
    return { error: mensaje(e, "No se pudo apagar la automatizacion.") };
  }
  revalidatePath(RUTA);
  return { ok: true };
}

// ================================================================ revision

export async function revisarEnvioAction(businessId: string, sendId: string, note: string): Promise<ResultadoDeAccion> {
  if (!note.trim()) return { error: "Escribe que se reviso." };
  try {
    await reviewAutomationSend(businessId, sendId, note.trim());
  } catch (e) {
    return { error: mensaje(e, "No se pudo anotar la revision.") };
  }
  revalidatePath(RUTA);
  return { ok: true };
}

// ============================================================== exclusiones

export async function registrarExclusionAction(
  businessId: string,
  input: { contactRef: string; scope: ExclusionScope; reason: string },
): Promise<ResultadoDeAccion> {
  if (!input.contactRef.trim()) return { fieldErrors: { contactRef: "Falta el contacto" } };
  if (!input.reason.trim()) return { fieldErrors: { reason: "Escribe el motivo" } };
  try {
    await registerContactExclusion(businessId, {
      contactRef: input.contactRef.trim(),
      scope: input.scope,
      reason: input.reason.trim(),
    });
  } catch (e) {
    return { error: mensaje(e, "No se pudo registrar la baja.") };
  }
  revalidatePath(RUTA);
  return { ok: true };
}

export async function resolverExclusionAction(
  businessId: string,
  id: string,
  accion: "confirmar" | "descartar" | "revocar",
  note: string,
  scope?: ExclusionScope,
): Promise<ResultadoDeAccion> {
  if (!note.trim()) return { error: "Hace falta un motivo." };
  try {
    if (accion === "confirmar") await confirmContactExclusion(businessId, id, scope ?? "AUTOMATED", note.trim());
    else if (accion === "descartar") await dismissContactExclusion(businessId, id, note.trim());
    else await revokeContactExclusion(businessId, id, note.trim());
  } catch (e) {
    return { error: mensaje(e, "No se pudo resolver la baja.") };
  }
  revalidatePath(RUTA);
  return { ok: true };
}
