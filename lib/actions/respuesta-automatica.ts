"use server";

import { revalidatePath } from "next/cache";

import { BackendError, getInstagramAutoReply, saveInstagramAutoReply } from "@/lib/api";

export interface RespuestaAutomaticaState {
  error?: string;
  fieldErrors?: Record<string, string>;
  savedAt?: number;
}

/**
 * Guarda la respuesta automatica desde el modal.
 *
 * <h3>Lo que no viene, no se toca</h3>
 *
 * El modal ensena un campo y esconde tres. Un formulario parcial que mandara
 * null en lo que no pinta borraria el numero de WhatsApp y los textos sin que
 * nadie lo viera: se leen los valores actuales y solo se cambia lo que el
 * formulario trae de verdad.
 *
 * Con agente, "Algo mas, solo para los comentarios" es la respuesta publica
 * fija (dispara el flujo sin clasificar intencion). Sin agente, el modo
 * decide: con la IA el tono es la instruccion; con plantilla, se vacia.
 *
 * Al guardar encendida, el backend contesta solo los comentarios pendientes
 * (el mismo pase que "Responder pendientes").
 */
export async function guardarRespuestaAutomaticaAction(
  businessId: string,
  _prev: RespuestaAutomaticaState,
  formData: FormData,
): Promise<RespuestaAutomaticaState> {
  const enabled = formData.get("enabled") === "on";
  const modo = String(formData.get("modo") ?? "ia");

  try {
    const actuales = await getInstagramAutoReply(businessId);

    const numeroCrudo = formData.get("whatsappNumber");
    const whatsappNumber =
      numeroCrudo == null ? actuales.whatsappNumber : String(numeroCrudo).trim() || null;

    const dmCrudo = formData.get("dmText");
    const dmText = dmCrudo == null ? actuales.dmText : String(dmCrudo).trim() || null;

    const publicaCruda = formData.get("publicReply");
    const publicReply =
      publicaCruda == null ? actuales.publicReply : String(publicaCruda).trim() || null;

    // El tono solo se toca si el formulario lo mando: con plantilla se apaga
    // el modelo a proposito. Con el formulario del agente el campo es
    // publicReply ("Algo mas"), y el tono que antes vivia ahi no debe quedar
    // disparando por debajo cuando lo borran o lo mueven a publicReply.
    const toneCrudo = formData.get("tone");
    let tone: string | null;
    if (modo === "plantilla") {
      tone = null;
    } else if (toneCrudo == null && publicaCruda != null) {
      tone = null;
    } else if (toneCrudo == null) {
      tone = actuales.tone;
    } else {
      tone = String(toneCrudo).trim() || null;
    }

    // Con plantilla y sin texto propio, el enlace del mensaje directo necesita
    // el numero: sin el, quien comenta recibe un mensaje sin a donde ir.
    const usaElNumero = tone == null && (dmText === null || dmText.includes("{whatsapp}"));
    if (enabled && !whatsappNumber && usaElNumero) {
      return {
        fieldErrors: {
          whatsappNumber:
            "Pon el numero de WhatsApp: es a donde lleva el enlace del mensaje privado",
        },
      };
    }

    await saveInstagramAutoReply(businessId, {
      enabled,
      whatsappNumber,
      dmText,
      publicReply,
      tone,
    });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar. Intenta de nuevo." };
  }

  revalidatePath("/publicaciones", "layout");
  return { savedAt: Date.now() };
}
