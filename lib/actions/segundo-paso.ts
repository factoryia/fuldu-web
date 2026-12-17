"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  confirmSecondFactor,
  disableSecondFactor,
  newRecoveryCodes,
  startSecondFactor,
} from "@/lib/api";
import type { SecondFactorInicio } from "@/types";

const RUTA = "/ajustes/seguridad";

export interface SegundoPasoState {
  error?: string;
  /** El QR y el secreto, cuando se acaba de pulsar Activar. */
  inicio?: SecondFactorInicio;
  /** Los codigos de respaldo, que se ensenan UNA vez. */
  recoveryCodes?: string[];
  /** Cambia en cada exito, para que la pantalla sepa que algo paso. */
  hechoEn?: number;
}

function comoError(e: unknown, siNo: string): SegundoPasoState {
  if (e instanceof BackendError) return { error: e.message };
  return { error: siNo };
}

/** Pide el secreto y el QR. Todavia no exige nada al entrar. */
export async function empezarSegundoPasoAction(): Promise<SegundoPasoState> {
  try {
    return { inicio: await startSecondFactor(), hechoEn: Date.now() };
  } catch (e) {
    return comoError(e, "No se pudo empezar. Intenta de nuevo.");
  }
}

/**
 * Confirma con el primer codigo del telefono. Devuelve los codigos de
 * respaldo, que es la unica vez que se pueden ver.
 *
 * Si falla, se devuelve el inicio tal cual estaba: perder el QR por teclear
 * mal un codigo obligaria a empezar de cero con otro secreto.
 */
export async function confirmarSegundoPasoAction(
  inicio: SecondFactorInicio,
  _prev: SegundoPasoState,
  formData: FormData,
): Promise<SegundoPasoState> {
  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { inicio, error: "Escribe el codigo que sale en el telefono." };

  try {
    const { recoveryCodes } = await confirmSecondFactor(code);
    revalidatePath(RUTA);
    return { recoveryCodes, hechoEn: Date.now() };
  } catch (e) {
    return { ...comoError(e, "No se pudo confirmar. Intenta de nuevo."), inicio };
  }
}

export async function apagarSegundoPasoAction(
  _prev: SegundoPasoState,
  formData: FormData,
): Promise<SegundoPasoState> {
  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { error: "Escribe un codigo del telefono o uno de respaldo." };

  try {
    await disableSecondFactor(code);
    revalidatePath(RUTA);
    return { hechoEn: Date.now() };
  } catch (e) {
    return comoError(e, "No se pudo desactivar. Intenta de nuevo.");
  }
}

export async function nuevosCodigosAction(
  _prev: SegundoPasoState,
  formData: FormData,
): Promise<SegundoPasoState> {
  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { error: "Escribe el codigo que sale en el telefono." };

  try {
    const { recoveryCodes } = await newRecoveryCodes(code);
    revalidatePath(RUTA);
    return { recoveryCodes, hechoEn: Date.now() };
  } catch (e) {
    return comoError(e, "No se pudieron generar. Intenta de nuevo.");
  }
}
