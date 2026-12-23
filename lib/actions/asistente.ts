"use server";

import { askAssistant, BackendError, readAssistantPhoto, renewAssistantImageUrl } from "@/lib/api";
import { esMensaje, type ImagenDelAsistente, type Turno } from "@/lib/asistente/memoria";

export type { ImagenDelAsistente, Turno, TurnoMensaje, TurnoMarker } from "@/lib/asistente/memoria";

export interface RespuestaDelAsistente {
  error?: string;
  respuesta?: string;
  /** Las imagenes que se ensenaron con esta respuesta. Vacio si ninguna. */
  imagenes?: ImagenDelAsistente[];
}

/**
 * Le pregunta al asistente interno.
 *
 * Solo manda mensajes al backend: los markers de UI (pensando, buscando,
 * compactado) no viajan en el historial. Las imagenes tampoco: son de la
 * pantalla, y el modelo ya sabe por el texto lo que se enseno.
 */
export async function preguntarAlAsistente(
  businessId: string,
  pregunta: string,
  // Turno[] a secas y no "Turno[] | TurnoMensaje[]": con la union, TypeScript
  // no estrecha el resultado de .filter(esMensaje) y ve TurnoMarker, que no
  // tiene deLaPersona. Un TurnoMensaje[] ya es un Turno[] valido, asi que la
  // union no daba nada y rompia la compilacion.
  historial: Turno[],
): Promise<RespuestaDelAsistente> {
  const limpio = historial.filter(esMensaje).map(({ deLaPersona, texto }) => ({ deLaPersona, texto }));
  try {
    const r = await askAssistant(businessId, pregunta, limpio);
    return { respuesta: r.respuesta, imagenes: r.imagenes ?? [] };
  } catch (e) {
    if (e instanceof BackendError) {
      // El servidor de modelos PROPIO del negocio no contesto. Su mensaje sale
      // tal cual: nombra el modelo y dice como volver al de mezzi.
      //
      // El generico de abajo seria enganoso aqui —"vuelve a intentarlo en un
      // minuto" no arregla un servidor apagado— y ademas esconderia lo unico
      // accionable, que es que el servidor es suyo y lo puede encender.
      if (e.code === "modelo_caido") return { error: e.message };

      if (e.status === 503) {
        return {
          error:
            "El asistente no esta disponible en este momento. Vuelve a intentarlo en un minuto.",
        };
      }
      return { error: e.message };
    }
    return { error: "No se pudo hablar con el asistente." };
  }
}

/** Lee la foto de una orden (o cualquier otra) para mandarla como texto al asistente. */
export async function leerFotoParaElAsistente(
  businessId: string,
  datos: FormData,
): Promise<{ error?: string; lectura?: string }> {
  const foto = datos.get("foto");
  if (!(foto instanceof File) || foto.size === 0) return { error: "La foto llegó vacía." };
  try {
    return { lectura: (await readAssistantPhoto(businessId, foto)).lectura };
  } catch (e) {
    if (e instanceof BackendError && e.status === 400) return { error: e.message };
    return { error: "No se pudo leer la foto. Inténtalo de nuevo o escribe los datos." };
  }
}

/**
 * Una URL nueva para una imagen guardada en el historial, cuando la vieja
 * caduco. Si el servidor dice que no -no es de este negocio o ya no existe-,
 * no hay URL y la pantalla lo cuenta.
 */
export async function renovarImagenDelAsistente(
  businessId: string,
  clave: string,
): Promise<{ url?: string }> {
  try {
    const r = await renewAssistantImageUrl(businessId, clave);
    return { url: r.url };
  } catch {
    return {};
  }
}
