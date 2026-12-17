"use server";

import { revalidatePath } from "next/cache";

import { BackendError, saveShippingRates } from "@/lib/api";
import type { ShippingRate, ShippingRateInput } from "@/types";

export type TarifasResult = { ok: true; tarifas: ShippingRate[] } | { ok: false; message: string };

/**
 * Guarda la tabla de tarifas de envio entera, con la condicion de peso de cada
 * regla. Si una fila no vale o las reglas de un destino se contradicen, el
 * backend rechaza el cambio completo y se muestra su motivo tal cual.
 */
export async function guardarTarifasAction(businessId: string, rates: ShippingRateInput[]): Promise<TarifasResult> {
  try {
    const tarifas = await saveShippingRates(businessId, rates);
    revalidatePath("/admin/envios");
    return { ok: true, tarifas };
  } catch (e) {
    const message = e instanceof BackendError ? e.message : "No se pudieron guardar las tarifas";
    return { ok: false, message };
  }
}
