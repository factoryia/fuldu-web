"use server";

import { revalidatePath } from "next/cache";

import { BackendError, probarEscalation, saveEscalation } from "@/lib/api";
import type { EscalationTest } from "@/types";

const RUTA = "/ajustes/avisos";

export interface EscalamientoState {
  error?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: number;
}

/**
 * El umbral tal y como lo escribe la gente.
 *
 * "50.000.000", "$50.000.000", "50000000". Se quitan los separadores y se lee
 * como pesos enteros: en Colombia el punto separa miles, asi que leer
 * "50.000.000" como cincuenta seria dejar el aviso saltando con cualquier
 * cifra. Es la misma regla que ya usa el catalogo al importar precios.
 */
function umbral(valor: string): number | null | "invalido" {
  const limpio = valor.trim();
  if (limpio === "") return null;

  const digitos = limpio.replace(/[^0-9]/g, "");
  if (digitos === "") return "invalido";

  const numero = Number(digitos);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : "invalido";
}

export async function guardarAvisosAction(
  businessId: string,
  _prev: EscalamientoState,
  formData: FormData,
): Promise<EscalamientoState> {
  const enabled = formData.get("enabled") === "on";
  const keywords = String(formData.get("keywords") ?? "").trim();

  const monto = umbral(String(formData.get("amountThreshold") ?? ""));
  if (monto === "invalido") {
    return { fieldErrors: { amountThreshold: "Escribe solo el numero, por ejemplo 50.000.000" } };
  }

  // Encendida y sin nada que mirar no avisa nunca, y quien la enciende cree
  // que si. Vale mas decirlo aqui que dejarlo descubrir en vivo.
  if (enabled && monto === null && keywords === "") {
    return {
      fieldErrors: {
        amountThreshold: "Pon un monto o unas palabras: encendida y vacia no avisa de nada",
      },
    };
  }

  try {
    await saveEscalation(businessId, { enabled, amountThreshold: monto, keywords });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

export interface PruebaState {
  resultado?: EscalationTest;
  texto?: string;
  error?: string;
}

/** Prueba una frase contra lo YA guardado. No guarda nada. */
export async function probarAvisoAction(
  businessId: string,
  _prev: PruebaState,
  formData: FormData,
): Promise<PruebaState> {
  const texto = String(formData.get("texto") ?? "").trim();
  if (texto === "") return {};

  try {
    return { resultado: await probarEscalation(businessId, texto), texto };
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo probar. Intenta de nuevo." };
  }
}
